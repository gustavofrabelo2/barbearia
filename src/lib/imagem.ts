/**
 * Fotos enviadas pelo admin: o celular tira fotos de vários MB, então o site
 * reduz antes de enviar (lado maior até 800 px, formato WebP). Fica leve para
 * quem abre a vitrine e cabe no limite de 1 MB da pasta de fotos.
 */

export const LADO_MAXIMO_DA_FOTO = 800;

/** Novo tamanho mantendo a proporção. Imagens menores que o máximo ficam como estão. */
export function medidasReduzidas(
  largura: number,
  altura: number,
  maximo = LADO_MAXIMO_DA_FOTO,
): { largura: number; altura: number } {
  const maior = Math.max(largura, altura);
  if (maior <= maximo) return { largura, altura };
  const escala = maximo / maior;
  return { largura: Math.max(1, Math.round(largura * escala)), altura: Math.max(1, Math.round(altura * escala)) };
}

/**
 * Nome de arquivo único e seguro (o banco só aceita letras, números, - e _).
 * A extensão segue o tipo real: navegadores antigos que não geram WebP devolvem PNG.
 */
export function nomeDeArquivoDaFoto(tipo: string, agora = Date.now(), sorteio = Math.random()): string {
  const extensao = tipo === 'image/png' ? 'png' : tipo === 'image/jpeg' ? 'jpg' : 'webp';
  const aleatorio = Math.floor(sorteio * 1e9).toString(36);
  return `${agora.toString(36)}_${aleatorio}.${extensao}`;
}

/** Reduz e converte para WebP no navegador. */
export async function reduzirImagem(arquivo: File): Promise<Blob> {
  const bitmap = await createImageBitmap(arquivo);
  const { largura, altura } = medidasReduzidas(bitmap.width, bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = largura;
  canvas.height = altura;
  const contexto = canvas.getContext('2d');
  if (!contexto) throw new Error('IMAGEM_INVALIDA');
  contexto.drawImage(bitmap, 0, 0, largura, altura);
  bitmap.close();
  return new Promise((resolver, rejeitar) => {
    canvas.toBlob((blob) => (blob ? resolver(blob) : rejeitar(new Error('IMAGEM_INVALIDA'))), 'image/webp', 0.85);
  });
}
