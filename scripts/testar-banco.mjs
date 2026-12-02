/**
 * Testa o banco de dados SEM Docker, usando um Postgres embutido (pacote npm).
 *
 * Uso: npm run db:test
 *
 * O que faz:
 *  1. Liga um Postgres temporário (some ao final)
 *  2. Banco "testes": aplica o stub do Supabase + todas as migrations e roda supabase/tests/*.sql
 *  3. Banco "seed": aplica stub + migrations + supabase/seed/*.sql, provando que o seed funciona
 *
 * Limite: não testa o Auth real nem Edge Functions. Para isso use o Supabase local
 * (Docker) ou um projeto na nuvem.
 */
import EmbeddedPostgres from 'embedded-postgres';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const PORTA = 54329;
const pastaTemp = mkdtempSync(join(tmpdir(), 'barbearia-pg-'));

const servidor = new EmbeddedPostgres({
  databaseDir: join(pastaTemp, 'data'),
  user: 'postgres',
  password: 'postgres',
  port: PORTA,
  persistent: false,
  onLog: () => {},
  onError: () => {},
});

function arquivosSql(pasta) {
  return readdirSync(pasta)
    .filter((nome) => nome.endsWith('.sql'))
    .sort()
    .map((nome) => ({ nome, sql: readFileSync(join(pasta, nome), 'utf8') }));
}

async function conectar(banco) {
  const cliente = new pg.Client({
    host: '127.0.0.1',
    port: PORTA,
    user: 'postgres',
    password: 'postgres',
    database: banco,
  });
  await cliente.connect();
  // Igual ao Supabase: o schema "extensions" entra no caminho de busca.
  await cliente.query('set search_path = "$user", public, extensions');
  return cliente;
}

async function prepararBanco(nome) {
  await servidor.createDatabase(nome);
  const cliente = await conectar(nome);
  // O stub cria papéis (globais ao servidor): só na primeira vez.
  const stub = readFileSync(join(RAIZ, 'scripts', 'db', 'supabase-stub.sql'), 'utf8');
  const jaTemPapeis = (await cliente.query("select 1 from pg_roles where rolname = 'anon'")).rowCount;
  await cliente.query(jaTemPapeis ? stub.replace(/^create role .*$/gm, '') : stub);

  for (const { nome: arquivo, sql } of arquivosSql(join(RAIZ, 'supabase', 'migrations'))) {
    try {
      await cliente.query(sql);
    } catch (erro) {
      throw new Error(`Migration ${arquivo} falhou: ${erro.message}`);
    }
  }
  return cliente;
}

let falhas = 0;
let total = 0;

try {
  await servidor.initialise();
  await servidor.start();

  // ---------- 1. Testes ----------
  const bancoTestes = await prepararBanco('testes');
  console.log('Migrations aplicadas com sucesso.\n');

  for (const { nome, sql } of arquivosSql(join(RAIZ, 'supabase', 'tests'))) {
    const avisos = [];
    const aoAvisar = (aviso) => avisos.push(aviso.message);
    bancoTestes.on('notice', aoAvisar);
    try {
      await bancoTestes.query(sql);
      const ok = avisos.filter((m) => m.startsWith('ok - '));
      total += ok.length;
      console.log(`PASSOU  ${nome} (${ok.length} verificações)`);
      for (const linha of ok) console.log(`          ${linha}`);
    } catch (erro) {
      falhas += 1;
      console.log(`FALHOU  ${nome}`);
      for (const linha of avisos.filter((m) => m.startsWith('ok - '))) console.log(`          ${linha}`);
      console.log(`          ERRO: ${erro.message}`);
      await bancoTestes.query('rollback').catch(() => {});
      await bancoTestes.query('reset role').catch(() => {});
    } finally {
      bancoTestes.off('notice', aoAvisar);
    }
  }
  await bancoTestes.end();

  // ---------- 2. Seed ----------
  const bancoSeed = await prepararBanco('seed');
  try {
    // Mesma ordem do supabase/config.toml: vitrine primeiro, contas depois.
    for (const arquivo of ['vitrine.sql', 'contas-locais.sql']) {
      await bancoSeed.query(readFileSync(join(RAIZ, 'supabase', 'seed', arquivo), 'utf8'));
    }
    const { rows } = await bancoSeed.query(`
      select
        (select count(*) from public.services) as servicos,
        (select count(*) from public.barbers) as barbeiros,
        (select count(*) from public.plans) as planos,
        (select count(*) from public.profiles) as usuarios,
        (select count(*) from public.user_roles where role = 'admin') as admins
    `);
    console.log(`\nPASSOU  seed ${JSON.stringify(rows[0])}`);
  } catch (erro) {
    falhas += 1;
    console.log(`\nFALHOU  seed\n          ERRO: ${erro.message}`);
  }
  await bancoSeed.end();
} catch (erro) {
  falhas += 1;
  console.error(`\nERRO: ${erro.message}`);
} finally {
  await servidor.stop().catch(() => {});
  rmSync(pastaTemp, { recursive: true, force: true });
}

console.log(
  falhas === 0
    ? `\nTudo certo: ${total} verificações passaram.`
    : `\n${falhas} arquivo(s) com falha. Veja os erros acima.`,
);
process.exitCode = falhas === 0 ? 0 : 1;
