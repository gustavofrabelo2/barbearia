import { useQuery } from '@tanstack/react-query';
import { ChartColumn } from 'lucide-react';
import { useState } from 'react';

import { Card } from '@/components/ui/Card';
import { EmptyState, ErrorState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { buscarRelatorio, type Relatorio } from '@/features/admin/api';
import { useMeuPapel } from '@/features/admin/papel';
import { periodoPronto, preencherDias, type PeriodoPronto } from '@/lib/calendario';
import { juntarClasses } from '@/lib/classes';
import { dataLocal, formatarDataSemHora, formatarPreco } from '@/lib/formato';
import { t } from '@/strings/pt-BR';

const PERIODOS: { valor: PeriodoPronto; rotulo: string }[] = [
  { valor: 'esteMes', rotulo: t.admin.periodoEsteMes },
  { valor: 'mesPassado', rotulo: t.admin.periodoMesPassado },
  { valor: '7dias', rotulo: t.admin.periodo7Dias },
  { valor: '30dias', rotulo: t.admin.periodo30Dias },
];

function Numero({ rotulo, valor, dica }: { rotulo: string; valor: string | null; dica?: string }) {
  return (
    <Card>
      <p className="text-sm text-muted">{rotulo}</p>
      {valor === null ? (
        <Skeleton className="mt-2 h-8 w-24" />
      ) : (
        <p className="mt-1 text-2xl font-semibold tabular-nums">{valor}</p>
      )}
      {dica ? <p className="mt-1 text-xs text-muted">{dica}</p> : null}
    </Card>
  );
}

/** Barras verticais de uma série só (faturamento por dia). Passe o mouse ou o dedo para ver o valor. */
function GraficoPorDia({ dias }: { dias: Relatorio['por_dia'] }) {
  const maior = Math.max(1, ...dias.map((d) => d.faturamento_cents));
  // Sem nenhum real no período, um gráfico vazio só confunde.
  if (dias.every((d) => d.faturamento_cents === 0)) {
    return <p className="text-sm text-muted">{t.admin.relatorioSemFaturamento}</p>;
  }
  const ultimo = dias.at(-1);
  return (
    <figure className="flex flex-col gap-2">
      <span className="text-xs text-muted">{formatarPreco(maior)}</span>
      <div className="flex h-40 items-end gap-0.5 border-b border-border">
        {dias.map((d) => {
          const altura = (d.faturamento_cents / maior) * 100;
          const texto = `${formatarDataSemHora(d.dia)}: ${formatarPreco(d.faturamento_cents)} (${d.concluidos} ${t.admin.relatorioColunaAtendimentos.toLowerCase()})`;
          return (
            // A área de toque ocupa a coluna inteira, não só a barra.
            <div
              key={d.dia}
              role="img"
              aria-label={texto}
              tabIndex={0}
              className="group relative flex h-full flex-1 items-end outline-none"
            >
              <div
                className="w-full rounded-t bg-primary transition-opacity group-hover:opacity-80 group-focus:opacity-80"
                style={{ height: d.faturamento_cents > 0 ? `max(${altura}%, 2px)` : 0 }}
              />
              <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 rounded-md border border-border bg-surface px-2 py-1 text-xs whitespace-nowrap text-fg shadow-lg group-hover:block group-focus:block">
                {texto}
              </span>
            </div>
          );
        })}
      </div>
      <figcaption className="flex justify-between text-xs text-muted">
        <span>{dias[0] ? formatarDataSemHora(dias[0].dia).slice(0, 5) : ''}</span>
        <span>{ultimo ? formatarDataSemHora(ultimo.dia).slice(0, 5) : ''}</span>
      </figcaption>
    </figure>
  );
}

/** Barra horizontal fina, com o valor escrito ao lado (a cor nunca é a única informação). */
function BarraHorizontal({ fracao }: { fracao: number }) {
  return (
    <div className="mt-1 h-2 w-full rounded-full bg-surface-alt" aria-hidden>
      <div
        className="h-2 rounded-full bg-primary"
        style={{ width: `${fracao > 0 ? Math.max(fracao * 100, 2) : 0}%` }}
      />
    </div>
  );
}

export default function Relatorios() {
  const hoje = dataLocal();
  const [tipo, setTipo] = useState<PeriodoPronto>('esteMes');
  const periodo = periodoPronto(tipo, hoje);
  const ehDemo = useMeuPapel().data === 'admin_demo';

  const consulta = useQuery({
    queryKey: ['admin', 'relatorio', periodo.de, periodo.ate],
    queryFn: () => buscarRelatorio(periodo.de, periodo.ate),
  });
  const r = consulta.data;
  const carregando = consulta.isPending;
  const vazio = r !== undefined && r.concluidos + r.faltas + r.cancelados + r.agendados === 0;

  const maiorBarbeiro = Math.max(1, ...(r?.por_barbeiro ?? []).map((b) => b.faturamento_cents));
  const maiorServico = Math.max(1, ...(r?.por_servico ?? []).map((s) => s.quantidade));
  const dias = r
    ? preencherDias(periodo.de, periodo.ate, r.por_dia, (dia) => ({
        dia,
        concluidos: 0,
        faturamento_cents: 0,
      }))
    : [];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="titulo text-4xl">{t.admin.relatoriosTitulo}</h1>
        <p className="text-muted">{t.admin.relatoriosSubtitulo}</p>
        {ehDemo ? <p className="mt-1 text-sm text-muted">{t.admin.relatorioDemo}</p> : null}
      </div>

      <div className="flex flex-col gap-2">
        <div
          role="group"
          aria-label={t.admin.relatoriosPeriodo}
          className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1"
        >
          {PERIODOS.map((p) => (
            <button
              key={p.valor}
              type="button"
              aria-pressed={tipo === p.valor}
              onClick={() => setTipo(p.valor)}
              className={juntarClasses(
                'shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition-colors',
                tipo === p.valor
                  ? 'border-primary bg-primary text-on-primary'
                  : 'border-border bg-surface hover:border-primary',
              )}
            >
              {p.rotulo}
            </button>
          ))}
        </div>
        <p className="text-sm text-muted">
          {formatarDataSemHora(periodo.de)} – {formatarDataSemHora(periodo.ate)}
        </p>
      </div>

      {consulta.isError ? (
        <ErrorState
          mensagem={t.admin.relatorioErro}
          aoTentarDeNovo={() => void consulta.refetch()}
        />
      ) : (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          <Numero
            rotulo={t.admin.relatorioFaturamento}
            valor={carregando ? null : formatarPreco(r?.faturamento_cents ?? 0)}
            dica={t.admin.relatorioFaturamentoDica}
          />
          <Numero
            rotulo={t.admin.relatorioAtendimentos}
            valor={carregando ? null : String(r?.concluidos ?? 0)}
          />
          <Numero
            rotulo={t.admin.relatorioTicket}
            valor={
              carregando
                ? null
                : r?.ticket_medio_cents == null
                  ? t.admin.semDado
                  : formatarPreco(r.ticket_medio_cents)
            }
          />
          <Numero
            rotulo={t.admin.relatorioComparecimento}
            valor={
              carregando
                ? null
                : r?.comparecimento == null
                  ? t.admin.semDado
                  : `${r.comparecimento}%`
            }
            dica={r ? `${r.faltas} ${t.admin.relatorioComparecimentoDica}` : undefined}
          />
          <Numero
            rotulo={t.admin.relatorioCancelados}
            valor={carregando ? null : String(r?.cancelados ?? 0)}
          />
          <Numero
            rotulo={t.admin.relatorioPrevisto}
            valor={carregando ? null : formatarPreco(r?.previsto_cents ?? 0)}
            dica={
              r ? `${r.agendados} ${t.admin.relatorioColunaAtendimentos.toLowerCase()}` : undefined
            }
          />
        </div>
      )}

      {vazio ? <EmptyState icone={ChartColumn} titulo={t.admin.relatorioVazio} texto="" /> : null}

      {r && !vazio ? (
        <>
          <section className="flex flex-col gap-3">
            <h2 className="text-lg font-medium">{t.admin.relatorioPorDia}</h2>
            <Card>
              <GraficoPorDia dias={dias} />
            </Card>
          </section>

          <div className="grid gap-6 md:grid-cols-2">
            <section className="flex flex-col gap-3">
              <h2 className="text-lg font-medium">{t.admin.relatorioPorBarbeiro}</h2>
              <Card>
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-muted">
                      <th className="pb-2 font-normal">{t.admin.relatorioColunaBarbeiro}</th>
                      <th className="pb-2 text-right font-normal">
                        {t.admin.relatorioColunaAtendimentos}
                      </th>
                      <th className="pb-2 text-right font-normal">
                        {t.admin.relatorioColunaFaltas}
                      </th>
                      <th className="pb-2 text-right font-normal">
                        {t.admin.relatorioColunaFaturamento}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {r.por_barbeiro.map((b) => (
                      <tr key={b.nome} className="border-t border-border">
                        <td className="py-2 pr-3">
                          <span className="font-medium">{b.nome}</span>
                          <BarraHorizontal fracao={b.faturamento_cents / maiorBarbeiro} />
                        </td>
                        <td className="py-2 text-right tabular-nums">{b.concluidos}</td>
                        <td className="py-2 text-right tabular-nums">{b.faltas}</td>
                        <td className="py-2 pl-2 text-right font-medium tabular-nums">
                          {formatarPreco(b.faturamento_cents)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Card>
            </section>

            <section className="flex flex-col gap-3">
              <h2 className="text-lg font-medium">{t.admin.relatorioServicos}</h2>
              <Card>
                {r.por_servico.length === 0 ? (
                  <p className="text-sm text-muted">{t.admin.relatorioVazio}</p>
                ) : (
                  <ul className="flex flex-col gap-3">
                    {r.por_servico.map((s) => (
                      <li key={s.nome} className="flex flex-col text-sm">
                        <div className="flex justify-between gap-3">
                          <span className="font-medium">{s.nome}</span>
                          <span className="text-muted tabular-nums">
                            {s.quantidade} {t.admin.relatorioVezes} ·{' '}
                            {formatarPreco(s.faturamento_cents)}
                          </span>
                        </div>
                        <BarraHorizontal fracao={s.quantidade / maiorServico} />
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </section>
          </div>
        </>
      ) : null}
    </div>
  );
}
