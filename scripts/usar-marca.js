/**
 * Aponta o app para a marca ativa.
 *
 * O empacotador do React Native (Metro) não consegue escolher uma pasta "na hora"
 * a partir de uma variável. Então este script grava um arquivo pequeno,
 * src/brand/active.generated.ts, que reexporta a marca escolhida.
 *
 * É chamado automaticamente pelo app.config.ts (a cada `expo start` / build)
 * e pelo `npm install` (postinstall). Você não precisa rodar na mão.
 */
const fs = require('node:fs');
const path = require('node:path');

const RAIZ = path.resolve(__dirname, '..');
const SLUG_VALIDO = /^[a-z0-9]+(-[a-z0-9]+)*$/;

function resolverSlug(slug) {
  const valor = (slug ?? process.env.BRAND ?? 'demo').trim() || 'demo';
  if (!SLUG_VALIDO.test(valor)) {
    throw new Error(
      `BRAND inválida: "${valor}". Use só letras minúsculas, números e hífen (ex.: barbearia-do-ze).`,
    );
  }
  const pasta = path.join(RAIZ, 'brands', valor);
  if (!fs.existsSync(path.join(pasta, 'brand.config.ts'))) {
    throw new Error(
      `Marca "${valor}" não encontrada em brands/${valor}/. Crie com: npm run brand:new ${valor}`,
    );
  }
  return valor;
}

function usarMarca(slug) {
  const valor = resolverSlug(slug);
  const destino = path.join(RAIZ, 'src', 'brand', 'active.generated.ts');
  const conteudo = [
    '// ARQUIVO GERADO AUTOMATICAMENTE por scripts/usar-marca.js. Não edite.',
    `// Marca ativa: ${valor} (definida pela variável BRAND).`,
    `export { brand } from '../../brands/${valor}/brand.config';`,
    `export { theme } from '../../brands/${valor}/theme';`,
    `export { fonts } from '../../brands/${valor}/fonts';`,
    `export { images } from '../../brands/${valor}/images';`,
    '',
  ].join('\n');

  const atual = fs.existsSync(destino) ? fs.readFileSync(destino, 'utf8') : null;
  if (atual !== conteudo) {
    fs.mkdirSync(path.dirname(destino), { recursive: true });
    fs.writeFileSync(destino, conteudo);
  }
  return valor;
}

module.exports = { usarMarca, resolverSlug, SLUG_VALIDO };

if (require.main === module) {
  const valor = usarMarca(process.argv[2]);
  console.log(`Marca ativa: ${valor}`);
}
