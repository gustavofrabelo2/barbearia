/**
 * Cria uma marca nova copiando a demo.
 *
 * Uso: npm run brand:new <slug>
 * Exemplo: npm run brand:new barbearia-do-ze
 *
 * O que faz:
 *  1. Copia brands/demo para brands/<slug>
 *  2. Ajusta slug, bundle ID, package e scheme no brand.config.ts
 *  3. Adiciona os perfis de build da marca no eas.json
 */
import { cpSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { SLUG_VALIDO } = require('./usar-marca.js');

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const slug = (process.argv[2] ?? '').trim();

function falhar(mensagem) {
  console.error(`\nErro: ${mensagem}\n`);
  process.exit(1);
}

if (!slug) falhar('informe o slug. Exemplo: npm run brand:new barbearia-do-ze');
if (!SLUG_VALIDO.test(slug)) {
  falhar('o slug só pode ter letras minúsculas, números e hífen (ex.: barbearia-do-ze).');
}

const origem = join(RAIZ, 'brands', 'demo');
const destino = join(RAIZ, 'brands', slug);
if (existsSync(destino)) falhar(`a pasta brands/${slug} já existe.`);

cpSync(origem, destino, { recursive: true });

// Bundle ID / package não aceitam hífen; scheme só aceita letras e números.
const semHifen = slug.replace(/-/g, '');
const arquivoConfig = join(destino, 'brand.config.ts');
const config = readFileSync(arquivoConfig, 'utf8')
  .replace("slug: 'demo'", `slug: '${slug}'`)
  .replaceAll('com.suaempresa.barbearia.demo', `com.suaempresa.barbearia.${semHifen}`)
  .replace("scheme: 'barbeariademo'", `scheme: 'barbearia${semHifen}'`)
  .replace('Marca de exemplo (barbearia fictícia). Ponto de partida de toda marca nova.', `Marca: ${slug}.`);
writeFileSync(arquivoConfig, config);

// Perfis de build por marca no eas.json
const arquivoEas = join(RAIZ, 'eas.json');
const eas = JSON.parse(readFileSync(arquivoEas, 'utf8'));
for (const perfil of ['development', 'preview', 'production']) {
  eas.build[`${slug}-${perfil}`] = {
    extends: perfil,
    channel: `${slug}-${perfil}`,
    env: { BRAND: slug },
  };
}
eas.submit[`${slug}-production`] = { extends: 'production' };
writeFileSync(arquivoEas, `${JSON.stringify(eas, null, 2)}\n`);

console.log(`
Marca criada em brands/${slug}/

Próximos passos:
  1. Edite brands/${slug}/brand.config.ts (nome, IDs das lojas, Supabase, contatos, textos)
  2. Edite brands/${slug}/theme.ts (cores e fontes)
  3. Troque os PNGs de brands/${slug}/assets/ pelas artes do cliente
  4. Rode o app com a marca:
       PowerShell:  $env:BRAND="${slug}"; npm start
       Git Bash:    BRAND=${slug} npm start
  5. Siga o checklist completo em docs/NOVA-BARBEARIA.md
`);
