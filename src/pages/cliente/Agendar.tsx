import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, CalendarX, Scissors, Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';

import { brand } from '@/brand';
import { CalendarioDoMes } from '@/components/CalendarioDoMes';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Dialogo } from '@/components/ui/Dialogo';
import { EmptyState, ErrorState } from '@/components/ui/EmptyState';
import { classesDoBotao } from '@/components/ui/estilos';
import { SkeletonLista } from '@/components/ui/Skeleton';
import {
  buscarDiasLivres,
  buscarHorarios,
  criarAgendamento,
  listarBarbeirosParaAgendar,
  remarcarAgendamento,
} from '@/features/agendamentos/api';
import { mensagemDeErroAgendamento } from '@/features/agendamentos/erros';
import { buscarConfiguracoes } from '@/features/config/api';
import { urlDaFoto } from '@/features/fotos/api';
import { listarServicos } from '@/features/servicos/api';
import {
  cortarPeriodo,
  mesDe,
  primeiroDiaDoMes,
  somarMeses,
  ultimoDiaDoMes,
} from '@/lib/calendario';
import { juntarClasses } from '@/lib/classes';
import {
  dataLocal,
  formatarDataLonga,
  formatarDuracao,
  formatarHora,
  formatarPreco,
  somarDias,
} from '@/lib/formato';
import { agruparPorPeriodo, unirHorarios, type HorarioDaGrade, type Periodo } from '@/lib/horarios';
import { t } from '@/strings/pt-BR';

const TITULO_PERIODO: Record<Periodo, string> = {
  manha: t.cliente.agendarPeriodoManha,
  tarde: t.cliente.agendarPeriodoTarde,
  noite: t.cliente.agendarPeriodoNoite,
};

/** Estado enviado para a página de agendamentos depois de agendar ou remarcar. */
export interface EstadoAposAgendar {
  criado?: boolean;
  remarcado?: boolean;
}

function LinhaResumo({
  rotulo,
  valor,
  destaque = false,
}: {
  rotulo: string;
  valor: string;
  destaque?: boolean;
}) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-muted">{rotulo}</span>
      <span className={juntarClasses('text-right font-medium', destaque && 'text-primary')}>
        {valor}
      </span>
    </div>
  );
}

function OpcaoBarbeiro({
  nome,
  texto,
  foto,
  selecionado,
  aoEscolher,
}: {
  nome: string;
  texto: string;
  foto: string | null | 'todos';
  selecionado: boolean;
  aoEscolher: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selecionado}
      onClick={aoEscolher}
      className={juntarClasses(
        'flex w-36 shrink-0 flex-col items-center gap-2 rounded-lg border bg-surface p-3 text-center transition-colors',
        selecionado ? 'border-primary ring-1 ring-primary' : 'border-border hover:border-primary',
      )}
    >
      {foto === 'todos' ? (
        <span className="flex size-14 items-center justify-center rounded-full bg-surface-alt text-muted">
          <Users className="size-6" aria-hidden />
        </span>
      ) : (
        <Avatar nome={nome} url={urlDaFoto(foto)} tamanho={56} />
      )}
      <span className="font-medium">{nome}</span>
      {texto ? <span className="line-clamp-2 text-xs text-muted">{texto}</span> : null}
    </button>
  );
}

/**
 * Agendar (ou remarcar): escolha do barbeiro, do dia no calendário do mês e do horário.
 * Parâmetros da URL: servicos=id,id · barbeiro=id (opcional) · remarcar=id do agendamento (opcional).
 * Quem decide o que está livre é o banco; a tela só mostra.
 */
export default function Agendar() {
  const navegar = useNavigate();
  const queryClient = useQueryClient();
  const [parametros] = useSearchParams();
  const servicosParam = parametros.get('servicos') ?? '';
  const servicoIds = useMemo(() => servicosParam.split(',').filter(Boolean), [servicosParam]);
  const remarcarId = parametros.get('remarcar');

  const hoje = dataLocal();
  const [barbeiroPedido, setBarbeiroPedido] = useState<string | null>(parametros.get('barbeiro'));
  const [mes, setMes] = useState(() => mesDe(hoje));
  const [diaPedido, setDiaPedido] = useState<string | null>(null);
  const [horarioEscolhido, setHorarioEscolhido] = useState<HorarioDaGrade | null>(null);

  // Mesma queryKey do Início: os dados já vêm do cache, sem nova chamada de rede.
  const consultaServicos = useQuery({ queryKey: ['servicos'], queryFn: listarServicos });
  const servicosEscolhidos = (consultaServicos.data ?? []).filter((s) => servicoIds.includes(s.id));
  const duracaoTotal = servicosEscolhidos.reduce((soma, s) => soma + s.duration_min, 0);
  const precoTotal = servicosEscolhidos.reduce((soma, s) => soma + s.price_cents, 0);

  const consultaConfig = useQuery({ queryKey: ['configuracoes'], queryFn: buscarConfiguracoes });
  const limite = consultaConfig.data
    ? somarDias(hoje, consultaConfig.data.max_booking_days_ahead)
    : null;

  const consultaBarbeiros = useQuery({
    queryKey: ['barbeiros-para-agendar', servicoIds],
    queryFn: () => listarBarbeirosParaAgendar(servicoIds),
    enabled: servicoIds.length > 0,
  });
  const barbeiros = consultaBarbeiros.data ?? [];
  // Se o barbeiro pedido não faz mais esses serviços (ou saiu), vale "qualquer barbeiro".
  const barbeiroId = barbeiros.some((b) => b.id === barbeiroPedido) ? barbeiroPedido : null;
  const barbeiroEscolhido = barbeiros.find((b) => b.id === barbeiroId) ?? null;

  const periodo = limite
    ? cortarPeriodo(primeiroDiaDoMes(mes), ultimoDiaDoMes(mes), hoje, limite)
    : null;
  const consultaDias = useQuery({
    queryKey: ['dias-livres', servicoIds, barbeiroId, periodo?.de, periodo?.ate],
    queryFn: () =>
      buscarDiasLivres(servicoIds, periodo?.de ?? hoje, periodo?.ate ?? hoje, barbeiroId),
    enabled: servicoIds.length > 0 && periodo !== null && consultaBarbeiros.isSuccess,
  });
  const diasLivres = useMemo(() => new Set(consultaDias.data ?? []), [consultaDias.data]);
  // Dia escolhido pelo cliente; se ele não estiver livre (ex.: trocou de mês ou de barbeiro), o primeiro livre.
  const dia = diaPedido && diasLivres.has(diaPedido) ? diaPedido : (consultaDias.data?.[0] ?? null);

  const consultaHorarios = useQuery({
    queryKey: ['horarios', servicoIds, dia, barbeiroId],
    queryFn: () => buscarHorarios(servicoIds, dia ?? hoje, barbeiroId),
    enabled: servicoIds.length > 0 && dia !== null,
  });
  const grupos = agruparPorPeriodo(unirHorarios(consultaHorarios.data ?? []), brand.timezone);

  const mutacao = useMutation({
    mutationFn: async (horario: HorarioDaGrade) => {
      if (remarcarId) await remarcarAgendamento(remarcarId, horario.starts_at, barbeiroId);
      else await criarAgendamento(servicoIds, horario.starts_at, barbeiroId);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['agendamentos'] });
      void queryClient.invalidateQueries({ queryKey: ['dias-livres'] });
      void queryClient.invalidateQueries({ queryKey: ['horarios'] });
      setHorarioEscolhido(null);
      const estado: EstadoAposAgendar = remarcarId ? { remarcado: true } : { criado: true };
      void navegar('/app/agendamentos', { replace: true, state: estado });
    },
    onError: () => {
      // O horário pode ter sido ocupado por outra pessoa; atualiza a grade e o calendário.
      void queryClient.invalidateQueries({ queryKey: ['horarios'] });
      void queryClient.invalidateQueries({ queryKey: ['dias-livres'] });
    },
  });

  function escolherBarbeiro(id: string | null) {
    setBarbeiroPedido(id);
    setHorarioEscolhido(null);
  }

  function fecharConfirmacao() {
    setHorarioEscolhido(null);
    mutacao.reset();
  }

  if (servicoIds.length === 0) {
    return (
      <EmptyState
        icone={Scissors}
        titulo={t.cliente.erroServicoObrigatorio}
        texto={t.cliente.agendarSemServicosTexto}
      >
        <Link to="/app" className={classesDoBotao('primario', false)}>
          {t.comum.voltar}
        </Link>
      </EmptyState>
    );
  }

  const mesDeHoje = mesDe(hoje);
  const mesLimite = limite ? mesDe(limite) : mesDeHoje;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <Link
          to={remarcarId ? '/app/agendamentos' : '/app'}
          className="inline-flex w-fit items-center gap-1 text-sm text-muted hover:text-fg"
        >
          <ArrowLeft className="size-4" aria-hidden />
          {remarcarId ? t.comum.voltar : t.cliente.agendarTrocarServicos}
        </Link>
        <h1 className="titulo text-4xl">
          {remarcarId ? t.cliente.remarcarTitulo : t.cliente.agendarTitulo}
        </h1>
        {remarcarId ? <p className="text-muted">{t.cliente.remarcarTexto}</p> : null}
        {servicosEscolhidos.length > 0 ? (
          <p className="text-muted">
            {servicosEscolhidos.map((s) => s.name).join(', ')} · {formatarDuracao(duracaoTotal)}
          </p>
        ) : null}
      </div>

      {/* 1. Barbeiro */}
      <section className="flex flex-col gap-3" aria-labelledby="titulo-barbeiro">
        <h2 id="titulo-barbeiro" className="text-lg font-medium">
          {t.cliente.agendarBarbeiroTitulo}
        </h2>
        {consultaBarbeiros.isPending ? <SkeletonLista itens={1} altura={120} /> : null}
        {consultaBarbeiros.isError ? (
          <ErrorState
            mensagem={t.cliente.agendarErroBarbeiros}
            aoTentarDeNovo={() => void consultaBarbeiros.refetch()}
          />
        ) : null}
        {consultaBarbeiros.isSuccess && barbeiros.length === 0 ? (
          <EmptyState icone={Users} titulo={t.cliente.agendarSemBarbeiros} texto="">
            <Link to="/app" className={classesDoBotao('primario', false)}>
              {t.cliente.agendarTrocarServicos}
            </Link>
          </EmptyState>
        ) : null}
        {barbeiros.length > 0 ? (
          <div
            role="group"
            aria-labelledby="titulo-barbeiro"
            className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-1"
          >
            <OpcaoBarbeiro
              nome={t.cliente.agendarQualquerBarbeiro}
              texto={t.cliente.agendarQualquerBarbeiroTexto}
              foto="todos"
              selecionado={barbeiroId === null}
              aoEscolher={() => escolherBarbeiro(null)}
            />
            {barbeiros.map((b) => (
              <OpcaoBarbeiro
                key={b.id}
                nome={b.nome}
                texto={b.bio}
                foto={b.foto}
                selecionado={barbeiroId === b.id}
                aoEscolher={() => escolherBarbeiro(b.id)}
              />
            ))}
          </div>
        ) : null}
      </section>

      {barbeiros.length > 0 ? (
        <>
          {/* 2. Dia */}
          <section className="flex flex-col gap-3" aria-labelledby="titulo-dia">
            <h2 id="titulo-dia" className="text-lg font-medium">
              {t.cliente.agendarDiaTitulo}
            </h2>
            <CalendarioDoMes
              mes={mes}
              aoMudarMes={(passo) => setMes((atual) => somarMeses(atual, passo))}
              podeVoltar={mes > mesDeHoje}
              podeAvancar={mes < mesLimite}
              diasLivres={diasLivres}
              escolhido={dia}
              aoEscolher={setDiaPedido}
              carregando={consultaDias.isFetching}
            />
            {consultaDias.isError ? (
              <ErrorState
                mensagem={t.cliente.agendarErroDias}
                aoTentarDeNovo={() => void consultaDias.refetch()}
              />
            ) : null}
            {consultaDias.isSuccess && consultaDias.data.length === 0 ? (
              <p className="text-sm text-muted">{t.cliente.agendarSemDiasNoMes}</p>
            ) : null}
          </section>

          {/* 3. Horário */}
          {dia ? (
            <section className="flex flex-col gap-4" aria-labelledby="titulo-horario">
              <h2 id="titulo-horario" className="text-lg font-medium first-letter:uppercase">
                {formatarDataLonga(`${dia}T12:00:00Z`)}
              </h2>

              {consultaHorarios.isPending ? <SkeletonLista itens={3} altura={48} /> : null}
              {consultaHorarios.isError ? (
                <ErrorState
                  mensagem={t.cliente.agendarErroHorarios}
                  aoTentarDeNovo={() => void consultaHorarios.refetch()}
                />
              ) : null}
              {consultaHorarios.data && grupos.length === 0 ? (
                <EmptyState
                  icone={CalendarX}
                  titulo={t.cliente.agendarSemHorariosTitulo}
                  texto={t.cliente.agendarSemHorariosTexto}
                />
              ) : null}

              {grupos.map((grupo) => (
                <div key={grupo.periodo} className="flex flex-col gap-3">
                  <h3 className="text-sm font-medium tracking-wide text-muted uppercase">
                    {TITULO_PERIODO[grupo.periodo]}
                  </h3>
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
                </div>
              ))}
            </section>
          ) : null}
        </>
      ) : null}

      <Dialogo
        aberto={horarioEscolhido !== null}
        aoFechar={fecharConfirmacao}
        titulo={remarcarId ? t.cliente.remarcarTitulo : t.cliente.agendarResumoTitulo}
      >
        {horarioEscolhido ? (
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              {servicosEscolhidos.map((s) => (
                <LinhaResumo key={s.id} rotulo={s.name} valor={formatarPreco(s.price_cents)} />
              ))}
            </div>
            <div className="flex flex-col gap-1 border-t border-border pt-3">
              <LinhaResumo
                rotulo={t.cliente.agendarResumoBarbeiro}
                valor={barbeiroEscolhido?.nome ?? t.cliente.agendarResumoPrimeiroLivre}
              />
              <LinhaResumo
                rotulo={t.cliente.agendarResumoData}
                valor={formatarDataLonga(horarioEscolhido.starts_at)}
              />
              <LinhaResumo
                rotulo={t.cliente.agendarResumoHorario}
                valor={formatarHora(horarioEscolhido.starts_at)}
              />
              <LinhaResumo
                rotulo={t.cliente.agendarResumoDuracao}
                valor={formatarDuracao(duracaoTotal)}
              />
              <LinhaResumo
                rotulo={t.cliente.agendarResumoTotal}
                valor={formatarPreco(precoTotal)}
                destaque
              />
            </div>

            {mutacao.isError ? (
              <p role="alert" className="text-sm text-error">
                {mensagemDeErroAgendamento(mutacao.error)}
              </p>
            ) : null}

            <Button onClick={() => mutacao.mutate(horarioEscolhido)} carregando={mutacao.isPending}>
              {remarcarId ? t.cliente.remarcarConfirmar : t.cliente.botaoConfirmarAgendamento}
            </Button>
          </div>
        ) : null}
      </Dialogo>
    </div>
  );
}
