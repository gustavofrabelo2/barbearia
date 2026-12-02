import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, CalendarX, Scissors } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';

import { brand } from '@/brand';
import { Button } from '@/components/ui/Button';
import { Dialogo } from '@/components/ui/Dialogo';
import { EmptyState, ErrorState } from '@/components/ui/EmptyState';
import { classesDoBotao } from '@/components/ui/estilos';
import { SkeletonLista } from '@/components/ui/Skeleton';
import { buscarHorarios, criarAgendamento } from '@/features/agendamentos/api';
import { mensagemDeErroAgendamento } from '@/features/agendamentos/erros';
import { listarServicos } from '@/features/servicos/api';
import { juntarClasses } from '@/lib/classes';
import { dataLocal, formatarDataLonga, formatarDuracao, formatarHora, formatarPreco, proximosDias } from '@/lib/formato';
import { agruparPorPeriodo, unirHorarios, type HorarioDaGrade, type Periodo } from '@/lib/horarios';
import { t } from '@/strings/pt-BR';

const DIAS_VISIVEIS = 14;

const TITULO_PERIODO: Record<Periodo, string> = {
  manha: t.cliente.agendarPeriodoManha,
  tarde: t.cliente.agendarPeriodoTarde,
  noite: t.cliente.agendarPeriodoNoite,
};

/** Estado enviado para a página de agendamentos depois de agendar. */
export interface EstadoAposAgendar {
  criado?: boolean;
}

function LinhaResumo({ rotulo, valor, destaque = false }: { rotulo: string; valor: string; destaque?: boolean }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-muted">{rotulo}</span>
      <span className={juntarClasses('text-right font-medium', destaque && 'text-primary')}>{valor}</span>
    </div>
  );
}

/**
 * Escolha do dia e do horário. O barbeiro é escolhido pelo banco
 * (create_appointment pega um livre quando não informamos nenhum).
 */
export default function Agendar() {
  const navegar = useNavigate();
  const queryClient = useQueryClient();
  const [parametros] = useSearchParams();
  const servicosParam = parametros.get('servicos') ?? '';
  const servicoIds = useMemo(() => servicosParam.split(',').filter(Boolean), [servicosParam]);

  const dias = useMemo(() => proximosDias(DIAS_VISIVEIS), []);
  const [diaEscolhido, setDiaEscolhido] = useState(() => dataLocal());
  const [horarioEscolhido, setHorarioEscolhido] = useState<HorarioDaGrade | null>(null);

  // Mesma queryKey do Início: os dados já vêm do cache, sem nova chamada de rede.
  const consultaServicos = useQuery({ queryKey: ['servicos'], queryFn: listarServicos });
  const servicosEscolhidos = (consultaServicos.data ?? []).filter((s) => servicoIds.includes(s.id));
  const duracaoTotal = servicosEscolhidos.reduce((soma, s) => soma + s.duration_min, 0);
  const precoTotal = servicosEscolhidos.reduce((soma, s) => soma + s.price_cents, 0);

  const consultaHorarios = useQuery({
    queryKey: ['horarios', servicoIds, diaEscolhido],
    queryFn: () => buscarHorarios(servicoIds, diaEscolhido),
    enabled: servicoIds.length > 0,
  });
  const grupos = agruparPorPeriodo(unirHorarios(consultaHorarios.data ?? []), brand.timezone);

  const mutacao = useMutation({
    mutationFn: (horario: HorarioDaGrade) => criarAgendamento(servicoIds, horario.starts_at),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['agendamentos'] });
      setHorarioEscolhido(null);
      void navegar('/app/agendamentos', { replace: true, state: { criado: true } satisfies EstadoAposAgendar });
    },
    onError: () => {
      // O horário pode ter sido ocupado por outra pessoa; atualiza a grade.
      void queryClient.invalidateQueries({ queryKey: ['horarios', servicoIds, diaEscolhido] });
    },
  });

  function fecharConfirmacao() {
    setHorarioEscolhido(null);
    mutacao.reset();
  }

  if (servicoIds.length === 0) {
    return (
      <EmptyState icone={Scissors} titulo={t.cliente.erroServicoObrigatorio} texto={t.cliente.agendarSemServicosTexto}>
        <Link to="/app" className={classesDoBotao('primario', false)}>
          {t.comum.voltar}
        </Link>
      </EmptyState>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Link to="/app" className="inline-flex w-fit items-center gap-1 text-sm text-muted hover:text-fg">
          <ArrowLeft className="size-4" aria-hidden />
          {t.cliente.agendarTrocarServicos}
        </Link>
        <h1 className="titulo text-4xl">{t.cliente.agendarTitulo}</h1>
        {servicosEscolhidos.length > 0 ? (
          <p className="text-muted">
            {servicosEscolhidos.map((s) => s.name).join(', ')} · {formatarDuracao(duracaoTotal)}
          </p>
        ) : null}
      </div>

      <div role="group" aria-label={t.cliente.agendarDias} className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {dias.map((dia) => {
          const selecionado = dia.iso === diaEscolhido;
          return (
            <button
              key={dia.iso}
              type="button"
              aria-pressed={selecionado}
              aria-label={formatarDataLonga(`${dia.iso}T12:00:00Z`)}
              onClick={() => setDiaEscolhido(dia.iso)}
              className={juntarClasses(
                'flex w-14 shrink-0 flex-col items-center rounded-md border py-2 transition-colors',
                selecionado
                  ? 'border-primary bg-primary text-on-primary'
                  : 'border-border bg-surface hover:border-primary',
              )}
            >
              <span className={juntarClasses('text-xs', !selecionado && 'text-muted')}>{dia.diaSemanaCurto}</span>
              <span className="text-lg font-medium">{dia.dia}</span>
            </button>
          );
        })}
      </div>

      {consultaHorarios.isPending ? <SkeletonLista itens={3} altura={48} /> : null}

      {consultaHorarios.isError ? (
        <ErrorState mensagem={t.cliente.agendarErroHorarios} aoTentarDeNovo={() => void consultaHorarios.refetch()} />
      ) : null}

      {consultaHorarios.data && grupos.length === 0 ? (
        <EmptyState icone={CalendarX} titulo={t.cliente.agendarSemHorariosTitulo} texto={t.cliente.agendarSemHorariosTexto} />
      ) : null}

      {grupos.map((grupo) => (
        <section key={grupo.periodo} className="flex flex-col gap-3">
          <h2 className="text-sm font-medium tracking-wide text-muted uppercase">{TITULO_PERIODO[grupo.periodo]}</h2>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
            {grupo.horarios.map((horario) => (
              <button
                key={horario.starts_at}
                type="button"
                onClick={() => setHorarioEscolhido(horario)}
                className="rounded-md border border-border bg-surface py-2.5 font-medium transition-colors hover:border-primary"
              >
                {formatarHora(horario.starts_at)}
              </button>
            ))}
          </div>
        </section>
      ))}

      <Dialogo aberto={horarioEscolhido !== null} aoFechar={fecharConfirmacao} titulo={t.cliente.agendarResumoTitulo}>
        {horarioEscolhido ? (
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              {servicosEscolhidos.map((s) => (
                <LinhaResumo key={s.id} rotulo={s.name} valor={formatarPreco(s.price_cents)} />
              ))}
            </div>
            <div className="flex flex-col gap-1 border-t border-border pt-3">
              <LinhaResumo rotulo={t.cliente.agendarResumoData} valor={formatarDataLonga(horarioEscolhido.starts_at)} />
              <LinhaResumo rotulo={t.cliente.agendarResumoHorario} valor={formatarHora(horarioEscolhido.starts_at)} />
              <LinhaResumo rotulo={t.cliente.agendarResumoDuracao} valor={formatarDuracao(duracaoTotal)} />
              <LinhaResumo rotulo={t.cliente.agendarResumoTotal} valor={formatarPreco(precoTotal)} destaque />
            </div>

            {mutacao.isError ? (
              <p role="alert" className="text-sm text-error">
                {mensagemDeErroAgendamento(mutacao.error)}
              </p>
            ) : null}

            <Button onClick={() => mutacao.mutate(horarioEscolhido)} carregando={mutacao.isPending}>
              {t.cliente.botaoConfirmarAgendamento}
            </Button>
          </div>
        ) : null}
      </Dialogo>
    </div>
  );
}
