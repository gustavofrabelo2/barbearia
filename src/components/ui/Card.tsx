import type { ReactNode } from 'react';

import { juntarClasses } from '@/lib/classes';

interface Props {
  children: ReactNode;
  /** Se informado, o cartão vira um botão (ex.: escolher serviço). */
  aoClicar?: () => void;
  /** Destaca o cartão como escolhido. */
  selecionado?: boolean;
  rotuloAcessivel?: string;
  className?: string;
}

export function Card({ children, aoClicar, selecionado = false, rotuloAcessivel, className }: Props) {
  const classes = juntarClasses(
    'block w-full rounded-lg border bg-surface p-4 text-left',
    selecionado ? 'border-primary ring-1 ring-primary' : 'border-border',
    aoClicar && 'cursor-pointer transition-colors hover:border-primary',
    className,
  );

  if (aoClicar) {
    return (
      <button
        type="button"
        onClick={aoClicar}
        aria-pressed={selecionado}
        aria-label={rotuloAcessivel}
        className={classes}
      >
        {children}
      </button>
    );
  }
  return <div className={classes}>{children}</div>;
}
