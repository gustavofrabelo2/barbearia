import { nomeDeArquivoDaFoto, reduzirImagem } from '@/lib/imagem';
import { supabase } from '@/lib/supabase';

/**
 * Fotos da vitrine na pasta pública "fotos" do Supabase Storage.
 * O banco guarda só o caminho (ex.: servicos/<id>/<arquivo>.webp); o link
 * completo é montado aqui. Quem pode enviar é decidido pelo banco (migration
 * 20261205000100_fotos.sql), não pelo site.
 */

const PASTA = 'fotos';

export type TipoDeFoto = 'servicos' | 'barbeiros';

/** Link público da foto, ou null se não houver foto. */
export function urlDaFoto(caminho: string | null | undefined): string | null {
  if (!caminho) return null;
  return supabase.storage.from(PASTA).getPublicUrl(caminho).data.publicUrl;
}

/** Reduz, envia e devolve o caminho para gravar no cadastro. */
export async function enviarFoto(tipo: TipoDeFoto, id: string, arquivo: File): Promise<string> {
  const imagem = await reduzirImagem(arquivo);
  const caminho = `${tipo}/${id}/${nomeDeArquivoDaFoto(imagem.type)}`;
  const { error } = await supabase.storage.from(PASTA).upload(caminho, imagem, {
    contentType: imagem.type,
    cacheControl: '31536000',
    upsert: false,
  });
  if (error) throw error;
  return caminho;
}

/** Apaga o arquivo antigo. Falhar aqui não atrapalha: a foto só deixa de ser usada. */
export async function apagarFotoSemFalhar(caminho: string | null): Promise<void> {
  if (!caminho) return;
  await supabase.storage.from(PASTA).remove([caminho]);
}
