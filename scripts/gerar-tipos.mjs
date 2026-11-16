/**
 * Gera src/types/database.ts a partir do schema real do banco, SEM Docker.
 *
 * Uso: npm run db:types
 *
 * Liga o Postgres embutido, aplica as migrations e lê tabelas, enums e funções.
 * O arquivo sai no mesmo formato do `supabase gen types typescript`.
 * (Com Docker instalado, o comando oficial é: npm run db:types:supabase)
 */
import EmbeddedPostgres from 'embedded-postgres';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const PORTA = 54330;
const pastaTemp = mkdtempSync(join(tmpdir(), 'barbearia-tipos-'));

const servidor = new EmbeddedPostgres({
  databaseDir: join(pastaTemp, 'data'),
  user: 'postgres',
  password: 'postgres',
  port: PORTA,
  persistent: false,
  onLog: () => {},
  onError: () => {},
});

const NUMEROS = new Set(['int2', 'int4', 'int8', 'float4', 'float8', 'numeric', 'oid']);
const TEXTOS = new Set([
  'text', 'varchar', 'bpchar', 'uuid', 'date', 'time', 'timetz', 'timestamp', 'timestamptz',
  'interval', 'citext', 'name', 'bytea',
]);

/** Converte um tipo do Postgres em tipo TypeScript. */
function tipoTs(tipo, enums) {
  if (tipo.startsWith('_')) return `${tipoTs(tipo.slice(1), enums)}[]`;
  if (NUMEROS.has(tipo)) return 'number';
  if (TEXTOS.has(tipo)) return 'string';
  if (tipo === 'bool') return 'boolean';
  if (tipo === 'json' || tipo === 'jsonb') return 'Json';
  if (tipo === 'void') return 'undefined';
  if (enums.has(tipo)) return `Database["public"]["Enums"]["${tipo}"]`;
  return 'unknown';
}

try {
  await servidor.initialise();
  await servidor.start();
  await servidor.createDatabase('tipos');

  const db = new pg.Client({
    host: '127.0.0.1', port: PORTA, user: 'postgres', password: 'postgres', database: 'tipos',
  });
  await db.connect();
  await db.query('set search_path = "$user", public, extensions');
  await db.query(readFileSync(join(RAIZ, 'scripts', 'db', 'supabase-stub.sql'), 'utf8'));
  const pastaMigrations = join(RAIZ, 'supabase', 'migrations');
  for (const nome of readdirSync(pastaMigrations).filter((n) => n.endsWith('.sql')).sort()) {
    await db.query(readFileSync(join(pastaMigrations, nome), 'utf8'));
  }

  // ---------- Enums ----------
  const { rows: linhasEnum } = await db.query(`
    select t.typname as nome, array_agg(e.enumlabel order by e.enumsortorder)::text[] as valores
    from pg_type t
    join pg_enum e on e.enumtypid = t.oid
    join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public'
    group by t.typname order by t.typname`);
  const enums = new Map(linhasEnum.map((l) => [l.nome, l.valores]));

  // ---------- Tabelas ----------
  const { rows: colunas } = await db.query(`
    select c.table_name as tabela, c.column_name as coluna, c.udt_name as tipo,
           c.is_nullable = 'YES' as nulo,
           (c.column_default is not null or c.is_identity = 'YES') as tem_padrao
    from information_schema.columns c
    join information_schema.tables t
      on t.table_schema = c.table_schema and t.table_name = c.table_name
    where c.table_schema = 'public' and t.table_type = 'BASE TABLE'
    order by c.table_name, c.column_name`);

  const tabelas = new Map();
  for (const c of colunas) {
    if (!tabelas.has(c.tabela)) tabelas.set(c.tabela, []);
    tabelas.get(c.tabela).push(c);
  }

  // ---------- Funções (as que começam com _ são internas e ficam de fora) ----------
  const { rows: funcoes } = await db.query(`
    select p.proname as nome,
           coalesce(p.proargnames, '{}')::text[] as nomes,
           coalesce(p.proargmodes::text[], '{}') as modos,
           (select coalesce(array_agg(t.typname order by x.ord), '{}')
              from unnest(coalesce(p.proallargtypes, p.proargtypes::oid[])) with ordinality x(oid, ord)
              join pg_type t on t.oid = x.oid)::text[] as tipos,
           p.pronargs as qtd_entrada,
           p.pronargdefaults as qtd_padrao,
           p.proretset as retorna_conjunto,
           rt.typname as retorno
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    join pg_type rt on rt.oid = p.prorettype
    where n.nspname = 'public' and p.prokind = 'f'
      and rt.typname <> 'trigger' and p.proname not like '\\_%'
    order by p.proname`);

  // ---------- Montagem do arquivo ----------
  const linhas = [];
  const s = (texto) => linhas.push(texto);

  s('// ARQUIVO GERADO por scripts/gerar-tipos.mjs (npm run db:types). Não edite à mão.');
  s('// Reflete o schema definido em supabase/migrations/.');
  s('');
  s('export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];');
  s('');
  s('export type Database = {');
  s('  public: {');
  s('    Tables: {');
  for (const [nome, cols] of tabelas) {
    s(`      ${nome}: {`);
    s('        Row: {');
    for (const c of cols) {
      s(`          ${c.coluna}: ${tipoTs(c.tipo, enums)}${c.nulo ? ' | null' : ''};`);
    }
    s('        };');
    s('        Insert: {');
    for (const c of cols) {
      const opcional = c.nulo || c.tem_padrao ? '?' : '';
      s(`          ${c.coluna}${opcional}: ${tipoTs(c.tipo, enums)}${c.nulo ? ' | null' : ''};`);
    }
    s('        };');
    s('        Update: {');
    for (const c of cols) {
      s(`          ${c.coluna}?: ${tipoTs(c.tipo, enums)}${c.nulo ? ' | null' : ''};`);
    }
    s('        };');
    s('        Relationships: [];');
    s('      };');
  }
  s('    };');
  s('    Views: { [_ in never]: never };');
  s('    Functions: {');
  for (const f of funcoes) {
    const entradas = [];
    const saidas = [];
    f.tipos.forEach((tipo, i) => {
      const modo = f.modos[i] ?? 'i';
      const nome = f.nomes[i] ?? `arg${i}`;
      if (modo === 'i' || modo === 'b') entradas.push({ nome, tipo });
      if (modo === 't' || modo === 'o') saidas.push({ nome, tipo });
    });
    const primeiroOpcional = entradas.length - f.qtd_padrao;
    const args = entradas.length
      ? `{ ${entradas
          .map((a, i) => `${a.nome}${i >= primeiroOpcional ? '?' : ''}: ${tipoTs(a.tipo, enums)}`)
          .join('; ')} }`
      : 'Record<PropertyKey, never>';
    let retorno;
    if (saidas.length) {
      retorno = `{ ${saidas.map((a) => `${a.nome}: ${tipoTs(a.tipo, enums)}`).join('; ')} }[]`;
    } else {
      retorno = tipoTs(f.retorno, enums);
      if (f.retorna_conjunto) retorno += '[]';
    }
    s(`      ${f.nome}: { Args: ${args}; Returns: ${retorno} };`);
  }
  s('    };');
  s('    Enums: {');
  for (const [nome, valores] of enums) {
    s(`      ${nome}: ${valores.map((v) => `"${v}"`).join(' | ')};`);
  }
  s('    };');
  s('    CompositeTypes: { [_ in never]: never };');
  s('  };');
  s('};');
  s('');
  s('type Publico = Database["public"];');
  s('');
  s('/** Linha de uma tabela. Ex.: Tables<"services"> */');
  s('export type Tables<T extends keyof Publico["Tables"]> = Publico["Tables"][T]["Row"];');
  s('export type TablesInsert<T extends keyof Publico["Tables"]> = Publico["Tables"][T]["Insert"];');
  s('export type TablesUpdate<T extends keyof Publico["Tables"]> = Publico["Tables"][T]["Update"];');
  s('/** Valores de um enum. Ex.: Enums<"appointment_status"> */');
  s('export type Enums<T extends keyof Publico["Enums"]> = Publico["Enums"][T];');
  s('');

  const destino = join(RAIZ, 'src', 'types', 'database.ts');
  mkdirSync(dirname(destino), { recursive: true });
  writeFileSync(destino, linhas.join('\n'));
  console.log(
    `Gerado src/types/database.ts (${tabelas.size} tabelas, ${enums.size} enums, ${funcoes.length} funções)`,
  );
  await db.end();
} catch (erro) {
  console.error(`ERRO: ${erro.message}`);
  process.exitCode = 1;
} finally {
  await servidor.stop().catch(() => {});
  rmSync(pastaTemp, { recursive: true, force: true });
}
