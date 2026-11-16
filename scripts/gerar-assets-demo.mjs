/**
 * Desenha os assets da marca demo (ícone, ícone adaptativo, splash, logo e ícone
 * de notificação) sem depender de nenhum programa de imagem.
 *
 * Uso: npm run assets:demo
 *
 * Para uma barbearia de verdade, substitua os PNGs de brands/<slug>/assets/
 * pelas artes do cliente, mantendo os mesmos nomes e tamanhos.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { crc32, deflateSync } from 'node:zlib';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const DESTINO = join(RAIZ, 'brands', 'demo', 'assets');

const FUNDO = [0x0e, 0x0e, 0x10];
const DOURADO = [0xd4, 0xa2, 0x4c];
const CLARO = [0xf5, 0xf2, 0xea];
const BRANCO = [255, 255, 255];

// ---------- PNG mínimo (RGBA, 8 bits) ----------
function chunk(tipo, dados) {
  const corpo = Buffer.concat([Buffer.from(tipo, 'ascii'), dados]);
  const tamanho = Buffer.alloc(4);
  tamanho.writeUInt32BE(dados.length);
  const soma = Buffer.alloc(4);
  soma.writeUInt32BE(crc32(corpo) >>> 0);
  return Buffer.concat([tamanho, corpo, soma]);
}

function png(largura, altura, rgba) {
  const cabecalho = Buffer.alloc(13);
  cabecalho.writeUInt32BE(largura, 0);
  cabecalho.writeUInt32BE(altura, 4);
  cabecalho[8] = 8; // bits por canal
  cabecalho[9] = 6; // RGBA
  const linhas = Buffer.alloc((largura * 4 + 1) * altura);
  for (let y = 0; y < altura; y++) {
    const inicio = y * (largura * 4 + 1);
    linhas[inicio] = 0; // sem filtro
    rgba.copy(linhas, inicio + 1, y * largura * 4, (y + 1) * largura * 4);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', cabecalho),
    chunk('IDAT', deflateSync(linhas, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---------- Desenho: poste de barbeiro estilizado ----------
/** Distância até a borda de um retângulo arredondado (negativa = dentro). */
function retArredondado(x, y, meiaL, meiaA, raio) {
  const dx = Math.abs(x) - (meiaL - raio);
  const dy = Math.abs(y) - (meiaA - raio);
  const fora = Math.hypot(Math.max(dx, 0), Math.max(dy, 0));
  return fora + Math.min(Math.max(dx, dy), 0) - raio;
}

/**
 * Cor do desenho no ponto (x, y). O desenho ocupa de -0.5 a 0.5 na vertical.
 * Retorna null quando o ponto é vazio (transparente).
 */
function glifo(x, y, cores) {
  // Pontinha de cima
  if (Math.hypot(x, y + 0.455) < 0.045) return cores.metal;
  // Tampas de cima e de baixo
  if (retArredondado(x, y + 0.365, 0.2, 0.045, 0.03) < 0) return cores.metal;
  if (retArredondado(x, y - 0.365, 0.2, 0.045, 0.03) < 0) return cores.metal;
  if (retArredondado(x, y - 0.455, 0.13, 0.03, 0.02) < 0) return cores.metal;
  // Corpo com listras diagonais
  const corpo = retArredondado(x, y, 0.15, 0.3, 0.02);
  if (corpo < 0) {
    if (corpo > -0.02) return cores.metal; // contorno
    const fase = (((x + y) / 0.17) % 1 + 1) % 1;
    return fase < 0.5 ? cores.listra : cores.vao;
  }
  return null;
}

function renderizar(tamanho, { fundo, escala, cores }) {
  const rgba = Buffer.alloc(tamanho * tamanho * 4);
  const AMOSTRAS = 3; // suaviza as bordas
  for (let py = 0; py < tamanho; py++) {
    for (let px = 0; px < tamanho; px++) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      for (let sy = 0; sy < AMOSTRAS; sy++) {
        for (let sx = 0; sx < AMOSTRAS; sx++) {
          const x = ((px + (sx + 0.5) / AMOSTRAS) / tamanho - 0.5) / escala;
          const y = ((py + (sy + 0.5) / AMOSTRAS) / tamanho - 0.5) / escala;
          const cor = glifo(x, y, cores) ?? fundo;
          if (cor) {
            r += cor[0];
            g += cor[1];
            b += cor[2];
            a += 1;
          }
        }
      }
      const i = (py * tamanho + px) * 4;
      if (a > 0) {
        rgba[i] = Math.round(r / a);
        rgba[i + 1] = Math.round(g / a);
        rgba[i + 2] = Math.round(b / a);
        rgba[i + 3] = Math.round((a / (AMOSTRAS * AMOSTRAS)) * 255);
      }
    }
  }
  return png(tamanho, tamanho, rgba);
}

const coresMarca = { metal: DOURADO, listra: DOURADO, vao: null };
const coresIcone = { metal: DOURADO, listra: DOURADO, vao: CLARO };
const coresMono = { metal: BRANCO, listra: BRANCO, vao: null };

const arquivos = [
  // Ícone do app (1024x1024, sem transparência: exigência da Apple)
  ['icon.png', 1024, { fundo: FUNDO, escala: 0.62, cores: coresIcone }],
  // Ícone adaptativo Android: desenho menor, pois o sistema corta as bordas
  ['adaptive-foreground.png', 1024, { fundo: null, escala: 0.42, cores: coresIcone }],
  // Imagem central da tela de abertura
  ['splash.png', 512, { fundo: null, escala: 0.85, cores: coresMarca }],
  // Logo usado dentro do app
  ['logo.png', 512, { fundo: null, escala: 0.9, cores: coresMarca }],
  // Ícone de notificação Android (precisa ser branco com fundo transparente)
  ['notification-icon.png', 96, { fundo: null, escala: 0.9, cores: coresMono }],
];

mkdirSync(DESTINO, { recursive: true });
for (const [nome, tamanho, opcoes] of arquivos) {
  writeFileSync(join(DESTINO, nome), renderizar(tamanho, opcoes));
  console.log(`Gerado brands/demo/assets/${nome} (${tamanho}x${tamanho})`);
}
