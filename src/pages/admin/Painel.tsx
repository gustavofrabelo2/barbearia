import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarX, ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';

import { brand } from '@/brand';
import { Badge, type TomDoBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Dialogo } from '@/components/ui/Dialogo';
import { EmptyState, ErrorState } from '@/components/ui/EmptyState';
import { Skeleton, SkeletonLista } from '@/components/ui/Skeleton';
import {
  buscarIndicadores,
  cancelarPelaBarbearia,
  listarAgendaDoDia,
  marcarStatus,
  type AgendamentoDaAgenda,
} from '@/features/admin/api';
import { mensagemDeErroAdmin } from '@/features/admin/erros';
import { inicioDoDiaNoFuso } from '@/lib/admin';
import { dataLocal, formatarDataLonga, formatarHora, formatarPreco, formatarTelefone, somarDias } from '@/lib/formato';
import { t } from '@/strings/pt-BR';
import type { Enums } from '@/types/database';

const TOM: Record<Enums<'appointment_status'>, TomDoBadge> = {
  agendado: 'destaque',
  concluido: 'sucesso',
  falta: 'aviso',
  cancelado: 'erro',
};
const TEXTO: Record<Enums<'appointment_status'>, string> = {
  agendado: t.cliente.statusAgendado,
  concluido: t.cliente.statusConcluido,
  falta: t.cliente.statusFalta,
  cancelado: t.cliente.statusCancelado,
};

function Indicador({ rotulo, valor }: { rotulo: string; valor: string | null }) {
  return (
    <Card>
      <p className="text-sm text-muted">{rotulo}</p>
      {valor === null ? <Skeleton className="mt-2 h-8 w-20" /> : <p className="mt-1 text-2xl font-semibold">{valor}</p>}
    </Card>
  );
}

export default function Painel() {
  const queryClient = useQueryClient();
  const hoje = dataLocal();
  const [dia, setDia] = useState(hoje);
  const [paraCancelar, setParaCancelar] = useState<AgendamentoDaAgenda | null>(null);

  const indicadores = useQuery({ queryKey: ['admin', 'indicadores'], queryFn: buscarIndicadores });
  const agenda = useQuery({ queryKey: ['admin', 'agenda', dia], queryFn: () => listarAgendaDoDia(dia) });

  function atualizar() {
    void queryClient.invalidateQueries({ queryKey: ['admin'] });
  }

  const status = useMutation({
    mutationFn: ({ id, novo }: { id: string; novo: 'concluido' | 'falta' }) => marcarStatus(id, novo),
    onSuccess: atualizar,
  });
  const cancelamento = useMutation({
    mutationFn: cancelarPelaBarbearia,
    onSuccess: () => {
      setParaCancelar(null);
      atualizar();
    },
  });

  const i = indicadores.data;
  const carregandoIndicadores = indicadores.isPending;

  return (
    <div className="flex flex-col gap-8">
      <h1 className="titulo text-4xl">{t.admin.abaPainel}</h1>

      {indicadores.isError ? (
        <p role="alert" className="text-sm text-error">
          {mensagemDeErroAdmin(indicadores.error)}
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Indicador rotulo={t.admin.indicadorHoje} valor={carregandoIndicadores ? null : String(i?.agendamentos_hoje ?? 0)} />
          <Indicador
            rotulo={t.admin.indicadorFaturamento}
            valor={carregandoIndicadores ? null : formatarPreco(i?.faturamento_mes_cents ?? 0)}
          />
          <Indicador rotulo={t.admin.indicadorAssinantes} valor={carregandoIndicadores ? null : String(i?.assinantes_ativos ?? 0)} />
          <Indicador
            rotulo={t.admin.indicadorFaltas}
            valor={carregandoIndicadores ? null : i?.taxa_faltas == null ? t.admin.semDado : `${i.taxa_faltas}%`}
          />
        </div>
      )}

      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="titulo text-3xl">{t.admin.agendaTitulo}</h2>
            <p className="text-muted first-letter:uppercase">{formatarDataLonga(inicioDoDiaNoFuso(dia, brand.timezone))}</p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variante="secundario"
              larguraTotal={false}
              aria-label={t.admin.agendaDiaAnterior}
              onClick={() => setDia((d) => somarDias(d, -1))}
            >
              <ChevronLeft className="size-5" aria-hidden />
            </Button>
            <Button variante="secundario" larguraTotal={false} disabled={dia === hoje} onClick={() => setDia(hoje)}>
              {t.admin.agendaHoje}
            </Button>
            <Button
              variante="secundario"
              larguraTotal={false}
              aria-label={t.admin.agendaProximoDia}
              onClick={() => setDia((d) => somarDias(d, 1))}
            >
              <ChevronRight className="size-5" aria-hidden />
            </Button>
          </div>
        </div>

        {status.isError ? (
          <p role="alert" className="text-sm text-error">
            {mensagemDeErroAdmin(status.error)}
          </p>
        ) : null}

        {agenda.isPending ? <SkeletonLista itens={3} altura={120} /> : null}
        {agenda.isError ? (
          <ErrorState mensagem={t.admin.erroCarregar} aoTentarDeNovo={() => void agenda.refetch()} />
        ) : null}
        {agenda.data && agenda.data.length === 0 ? (
          <EmptyState icone={CalendarX} titulo={t.admin.agendaVazia} texto="" />
        ) : null}

        <ul className="flex flex-col gap-3">
          {agenda.data?.map((a) => (
            <li key={a.id}>
              <Card>
                <div className="flex flex-col gap-2">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-lg font-semibold">
                        {formatarHora(a.startsAt)} – {formatarHora(a.endsAt)}
                      </p>
                      <p className="font-medium">{a.clienteNome || t.admin.semNome}</p>
                      {a.clienteTelefone ? (
                        <p className="text-sm text-muted">{formatarTelefone(a.clienteTelefone)}</p>
                      ) : null}
                    </div>
                    <Badge texto={TEXTO[a.status]} tom={TOM[a.status]} />
                  </div>
                  <p className="text-sm text-muted">
                    {a.servicos.join(', ')} · {a.barberNome}
                  </p>
                  <p className="font-medium text-primary">{formatarPreco(a.totalPriceCents)}</p>

                  {a.status === 'agendado' ? (
                    <div className="mt-1 grid grid-cols-3 gap-2">
                      <Button
                        variante="secundario"
                        disabled={status.isPending}
                        onClick={() => status.mutate({ id: a.id, novo: 'concluido' })}
                      >
                        {t.admin.botaoConcluido}
                      </Button>
                      <Button
                        variante="secundario"
                        disabled={status.isPending}
                        onClick={() => status.mutate({ id: a.id, novo: 'falta' })}
                      >
                        {t.admin.botaoFalta}
                      </Button>
                      <Button variante="secundario" onClick={() => setParaCancelar(a)}>
                        {t.admin.botaoCancelar}
                      </Button>
                    </div>
                  ) : null}
                </div>
              </Card>
            </li>
          ))}
        </ul>
      </section>

      <Dialogo
        aberto={paraCancelar !== null}
        aoFechar={() => {
          setParaCancelar(null);
          cancelamento.reset();
        }}
        titulo={t.admin.cancelarTitulo}
      >
        {paraCancelar ? (
          <div className="flex flex-col gap-3">
            <p className="text-muted">{t.admin.cancelarTexto}</p>
            {cancelamento.isError ? (
              <p role="alert" className="text-sm text-error">
                {mensagemDeErroAdmin(cancelamento.error)}
              </p>
            ) : null}
            <Button
              variante="perigo"
              carregando={cancelamento.isPending}
              onClick={() => cancelamento.mutate(paraCancelar.id)}
            >
              {t.admin.cancelarConfirmar}
            </Button>
          </div>
        ) : null}
      </Dialogo>
    </div>
  );
}
