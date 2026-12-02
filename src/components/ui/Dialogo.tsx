import { X } from 'lucide-react';
import { useEffect, useId, useRef, type ReactNode } from 'react';

import { t } from '@/strings/pt-BR';

interface Props {
  aberto: boolean;
  aoFechar: () => void;
  titulo: string;
  children: ReactNode;
}

/**
 * Janela por cima da página (substitui o "Sheet" do app).
 * Usa o <dialog> nativo do navegador: prende o foco dentro dela e fecha no Esc.
 * No celular aparece presa embaixo; no computador, centralizada.
 */
export function Dialogo({ aberto, aoFechar, titulo, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const idTitulo = useId();

  useEffect(() => {
    const dialogo = ref.current;
    if (!dialogo) return;
    if (aberto && !dialogo.open) dialogo.showModal();
    if (!aberto && dialogo.open) dialogo.close();
  }, [aberto]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={idTitulo}
      onClose={aoFechar}
      // Clique na película escura (fora da caixa) fecha.
      onClick={(evento) => {
        if (evento.target === evento.currentTarget) aoFechar();
      }}
      className="mx-auto mt-auto mb-0 w-full max-w-full rounded-t-lg border border-border bg-surface p-0 text-fg backdrop:bg-overlay sm:mb-auto sm:max-w-lg sm:rounded-lg"
    >
      <div className="flex flex-col gap-4 p-6">
        <div className="flex items-start justify-between gap-4">
          <h2 id={idTitulo} className="titulo text-3xl">
            {titulo}
          </h2>
          <button
            type="button"
            onClick={aoFechar}
            aria-label={t.comum.fechar}
            className="-m-2 rounded-md p-2 text-muted hover:text-fg"
          >
            <X className="size-5" aria-hidden />
          </button>
        </div>
        {aberto ? children : null}
      </div>
    </dialog>
  );
}
