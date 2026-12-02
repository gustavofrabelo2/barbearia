import { juntarClasses } from '@/lib/classes';

export type VarianteBotao = 'primario' | 'secundario' | 'fantasma' | 'perigo';

const VARIANTES: Record<VarianteBotao, string> = {
  primario: 'bg-primary text-on-primary hover:opacity-90',
  secundario: 'border border-border bg-surface text-fg hover:bg-surface-alt',
  fantasma: 'text-primary hover:bg-surface-alt',
  perigo: 'bg-error text-on-status hover:opacity-90',
};

/**
 * Classes de botão. Exportadas à parte para que links (<Link>) possam ter
 * a mesma aparência de um <Button>.
 */
export function classesDoBotao(variante: VarianteBotao = 'primario', larguraTotal = true): string {
  return juntarClasses(
    'inline-flex min-h-12 items-center justify-center gap-2 rounded-md px-5 text-base font-medium',
    'transition-[opacity,background-color] disabled:cursor-not-allowed disabled:opacity-50',
    larguraTotal && 'w-full',
    VARIANTES[variante],
  );
}
