import { iniciais } from '@/lib/formato';

interface Props {
  nome: string | null | undefined;
  url?: string | null;
  /** Lado em px. */
  tamanho?: number;
}

/** Foto da pessoa, ou as iniciais do nome quando não há foto. */
export function Avatar({ nome, url, tamanho = 48 }: Props) {
  const estilo = { width: tamanho, height: tamanho, fontSize: tamanho * 0.38 };
  if (url) {
    return <img src={url} alt="" style={estilo} className="rounded-full object-cover" />;
  }
  return (
    <span
      aria-hidden
      style={estilo}
      className="inline-flex items-center justify-center rounded-full bg-surface-alt font-medium text-muted"
    >
      {iniciais(nome)}
    </span>
  );
}
