import { juntarClasses } from '@/lib/classes';

export type TomDoBadge = 'destaque' | 'sucesso' | 'aviso' | 'erro' | 'neutro';

const TONS: Record<TomDoBadge, string> = {
  destaque: 'bg-primary text-on-primary',
  sucesso: 'bg-success text-on-status',
  aviso: 'bg-warning text-on-status',
  erro: 'bg-error text-on-status',
  neutro: 'bg-surface-alt text-muted',
};

export function Badge({ texto, tom = 'neutro' }: { texto: string; tom?: TomDoBadge }) {
  return (
    <span
      className={juntarClasses(
        'inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
        TONS[tom],
      )}
    >
      {texto}
    </span>
  );
}
