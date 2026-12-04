import { ChevronLeft, ChevronRight } from 'lucide-react';

import { nomeDoMes, semanasDoMes } from '@/lib/calendario';
import { juntarClasses } from '@/lib/classes';
import { formatarDataLonga } from '@/lib/formato';
import { t } from '@/strings/pt-BR';

interface Props {
  /** "AAAA-MM" */
  mes: string;
  aoMudarMes: (passo: -1 | 1) => void;
  podeVoltar: boolean;
  podeAvancar: boolean;
  /** Dias (AAAA-MM-DD) com pelo menos um horário livre. Os outros ficam apagados. */
  diasLivres: ReadonlySet<string>;
  escolhido: string | null;
  aoEscolher: (dia: string) => void;
  carregando: boolean;
}

/** Mês inteiro em grade (domingo a sábado). Só dá para tocar nos dias com horário livre. */
export function CalendarioDoMes({
  mes,
  aoMudarMes,
  podeVoltar,
  podeAvancar,
  diasLivres,
  escolhido,
  aoEscolher,
  carregando,
}: Props) {
  const semanas = semanasDoMes(mes);

  return (
    <div className="flex flex-col gap-3 w-full max-w-md rounded-lg border border-border bg-surface p-3 sm:p-4">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => aoMudarMes(-1)}
          disabled={!podeVoltar}
          aria-label={t.cliente.agendarMesAnterior}
          className="rounded-md p-2 text-muted hover:text-fg disabled:opacity-30"
        >
          <ChevronLeft className="size-5" aria-hidden />
        </button>
        <span className="font-medium first-letter:uppercase" aria-live="polite">
          {nomeDoMes(mes)}
        </span>
        <button
          type="button"
          onClick={() => aoMudarMes(1)}
          disabled={!podeAvancar}
          aria-label={t.cliente.agendarMesSeguinte}
          className="rounded-md p-2 text-muted hover:text-fg disabled:opacity-30"
        >
          <ChevronRight className="size-5" aria-hidden />
        </button>
      </div>

      <div
        role="grid"
        aria-label={nomeDoMes(mes)}
        aria-busy={carregando}
        className={juntarClasses('flex flex-col gap-1', carregando && 'animate-pulse')}
      >
        <div role="row" className="grid grid-cols-7 gap-1">
          {t.cliente.calendarioDiasDaSemana.map((letra, i) => (
            <span key={i} role="columnheader" className="py-1 text-center text-xs text-muted">
              {letra}
            </span>
          ))}
        </div>
        {semanas.map((semana) => (
          <div key={semana[0]?.iso} role="row" className="grid grid-cols-7 gap-1">
            {semana.map((celula) => {
              if (!celula.doMes) return <span key={celula.iso} role="gridcell" />;
              const livre = diasLivres.has(celula.iso);
              const selecionado = celula.iso === escolhido;
              return (
                <span key={celula.iso} role="gridcell">
                  <button
                    type="button"
                    disabled={!livre}
                    aria-pressed={selecionado}
                    aria-label={`${formatarDataLonga(`${celula.iso}T12:00:00Z`)}, ${
                      livre ? t.cliente.agendarDiaLivre : t.cliente.agendarDiaSemHorario
                    }`}
                    onClick={() => aoEscolher(celula.iso)}
                    className={juntarClasses(
                      'flex aspect-square w-full items-center justify-center rounded-md text-sm transition-colors',
                      selecionado
                        ? 'bg-primary font-medium text-on-primary'
                        : livre
                          ? 'border border-border font-medium hover:border-primary'
                          : 'text-muted opacity-40',
                    )}
                  >
                    {celula.dia}
                  </button>
                </span>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
