import { LoaderCircle } from 'lucide-react';
import type { ButtonHTMLAttributes } from 'react';

import { juntarClasses } from '@/lib/classes';

import { classesDoBotao, type VarianteBotao } from './estilos';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: VarianteBotao;
  /** Mostra um indicador girando e bloqueia novos cliques. */
  carregando?: boolean;
  /** Ocupa toda a largura disponível (padrão: sim). */
  larguraTotal?: boolean;
}

export function Button({
  variante = 'primario',
  carregando = false,
  larguraTotal = true,
  disabled,
  className,
  children,
  type = 'button',
  ...resto
}: Props) {
  return (
    <button
      type={type}
      disabled={disabled || carregando}
      aria-busy={carregando || undefined}
      className={juntarClasses(classesDoBotao(variante, larguraTotal), className)}
      {...resto}
    >
      {carregando ? <LoaderCircle className="size-5 animate-spin" aria-hidden /> : null}
      {children}
    </button>
  );
}
