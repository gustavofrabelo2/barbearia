import { CircleAlert, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { t } from '@/strings/pt-BR';

import { Button } from './Button';

interface PropsVazio {
  icone: LucideIcon;
  titulo: string;
  texto: string;
  children?: ReactNode;
}

/** Quando não há nada para mostrar (lista vazia). */
export function EmptyState({ icone: Icone, titulo, texto, children }: PropsVazio) {
  return (
    <div className="flex flex-col items-center gap-3 px-4 py-10 text-center">
      <span className="flex size-16 items-center justify-center rounded-full bg-surface-alt text-muted">
        <Icone className="size-7" aria-hidden />
      </span>
      <h2 className="text-lg font-medium">{titulo}</h2>
      <p className="max-w-sm text-muted">{texto}</p>
      {children}
    </div>
  );
}

/** Quando a busca de dados falhou. */
export function ErrorState({ mensagem, aoTentarDeNovo }: { mensagem: string; aoTentarDeNovo: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 px-4 py-10 text-center">
      <span className="flex size-16 items-center justify-center rounded-full bg-surface-alt text-error">
        <CircleAlert className="size-7" aria-hidden />
      </span>
      <h2 className="text-lg font-medium">{t.erros.tituloGenerico}</h2>
      <p className="max-w-sm text-muted">{mensagem}</p>
      <Button variante="secundario" larguraTotal={false} onClick={aoTentarDeNovo}>
        {t.comum.tentarDeNovo}
      </Button>
    </div>
  );
}
