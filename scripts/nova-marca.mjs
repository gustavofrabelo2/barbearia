/**
 * Cria uma marca nova copiando a demo.
 *
 * Uso: npm run brand:new <slug>
 * Exemplo: npm run brand:new barbearia-do-ze
 *
 * O que faz:
 *  1. Copia brands/demo para brands/<slug>
 *  2. Ajusta o slug no brand.config.ts
 */
import { cpSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SLUG_VALIDO = /^[a-z0-9]+(-[a-z0-9]+)*$/;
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

const arquivoConfig = join(destino, 'brand.config.ts');
const config = readFileSync(arquivoConfig, 'utf8')
  .replace("slug: 'demo'", `slug: '${slug}'`)
  .replace('Marca de exemplo (barbearia fictícia). Ponto de partida de toda marca nova.', `Marca: ${slug}.`);
writeFileSync(arquivoConfig, config);

console.log(`
Marca criada em brands/${slug}/

Próximos passos:
  1. Edite brands/${slug}/brand.config.ts (nome, Supabase, contatos, textos)
  2. Edite brands/${slug}/theme.ts (cores e fontes) e brands/${slug}/fonts.ts
  3. Troque logo.png e icon.png em brands/${slug}/assets/ pelas artes do cliente
  4. Rode o site com a marca:
       PowerShell:  $env:BRAND="${slug}"; npm run dev
       Git Bash:    BRAND=${slug} npm run dev
  5. Gere o site final:  BRAND=${slug} npm run build   (sai em dist/)
`);
