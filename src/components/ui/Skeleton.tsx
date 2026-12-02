import { juntarClasses } from '@/lib/classes';
import { t } from '@/strings/pt-BR';

/** Bloco cinza pulsando, no lugar do conteúdo que ainda está carregando. */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={juntarClasses('animate-pulse rounded-md bg-surface-alt', className)} />;
}

/** Lista de blocos de carregamento (cartões). */
export function SkeletonLista({ itens = 3, altura = 76 }: { itens?: number; altura?: number }) {
  return (
    <div role="status" aria-label={t.comum.carregando} className="flex flex-col gap-3">
      {Array.from({ length: itens }, (_, indice) => (
        <div key={indice} style={{ height: altura }} className="animate-pulse rounded-lg bg-surface-alt" />
      ))}
    </div>
  );
}
