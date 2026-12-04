import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarClock, CircleCheck } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation } from 'react-router';

import { Badge, type TomDoBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Dialogo } from '@/components/ui/Dialogo';
import { EmptyState, ErrorState } from '@/components/ui/EmptyState';
import { classesDoBotao } from '@/components/ui/estilos';
import { SkeletonLista } from '@/components/ui/Skeleton';
import { cancelarAgendamento, listarMeusAgendamentos } from '@/features/agendamentos/api';
import { mensagemDeErroAgendamento } from '@/features/agendamentos/erros';
import { buscarConfiguracoes } from '@/features/config/api';
import { separarProximosEHistorico, type AgendamentoCompleto } from '@/lib/agendamentos';
import { formatarDataLonga, formatarHora, formatarPreco } from '@/lib/formato';
import { podeAlterar } from '@/lib/horarios';
import type { EstadoAposAgendar } from '@/pages/cliente/Agendar';
import { t } from '@/strings/pt-BR';
import type { Enums } from '@/types/database';

const TOM_DO_STATUS: Record<Enums<'appointment_status'>, TomDoBadge> = {
  agendado: 'destaque',
  concluido: 'sucesso',
  falta: 'aviso',
  cancelado: 'erro',
};

const TEXTO_DO_STATUS: Record<Enums<'appointment_status'>, string> = {
  agendado: t.cliente.statusAgendado,
  concluido: t.cliente.statusConcluido,
  falta: t.cliente.statusFalta,
  cancelado: t.cliente.statusCancelado,
};

interface PropsItem {
  agendamento: AgendamentoCompleto;
  antecedenciaMin: number;
  aoCancelar: (agendamento: AgendamentoCompleto) => void;
}

function ItemAgendamento({ agendamento, antecedenciaMin, aoCancelar }: PropsItem) {
  // Só para mostrar ou esconder o botão. Quem decide de verdade é o banco
  // (cancel_appointment confere o prazo de novo).
  const podeCancelar =
    agendamento.status === 'agendado' && podeAlterar(agendamento.startsAt, antecedenciaMin);

  return (
    <Card>
      <div className="flex flex-col gap-2">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col">
            <span className="font-medium first-letter:uppercase">
              {formatarDataLonga(agendamento.startsAt)}
            </span>
            <span className="text-muted">{formatarHora(agendamento.startsAt)}</span>
          </div>
          <Badge
            texto={TEXTO_DO_STATUS[agendamento.status]}
            tom={TOM_DO_STATUS[agendamento.status]}
          />
        </div>

        <p className="text-sm text-muted">
          {agendamento.servicos.map((s) => s.nome).join(', ')}
          {agendamento.barberNome ? ` · ${agendamento.barberNome}` : ''}
        </p>

        <p className="font-medium text-primary">{formatarPreco(agendamento.totalPriceCents)}</p>

        {agendamento.status === 'agendado' ? (
          podeCancelar ? (
            // Remarcar segue o mesmo prazo do cancelamento (o banco confere em reschedule_appointment).
            <div className="grid gap-2 sm:grid-cols-2">
              <Link
                to={{
                  pathname: '/app/agendar',
                  search: new URLSearchParams({
                    servicos: agendamento.servicos.map((s) => s.id).join(','),
                    barbeiro: agendamento.barberId,
                    remarcar: agendamento.id,
                  }).toString(),
                }}
                className={classesDoBotao('primario')}
              >
                {t.cliente.botaoRemarcar}
              </Link>
              <Button variante="secundario" onClick={() => aoCancelar(agendamento)}>
                {t.cliente.botaoCancelarAgendamento}
              </Button>
            </div>
          ) : (
            <p className="text-sm text-muted">{t.cliente.avisoAntecedenciaCancelamento}</p>
          )
        ) : null}
      </div>
    </Card>
  );
}

export default function Agendamentos() {
  const queryClient = useQueryClient();
  const estado = useLocation().state as EstadoAposAgendar | null;
  const [paraCancelar, setParaCancelar] = useState<AgendamentoCompleto | null>(null);
  // A faixa "Agendamento confirmado!" some depois de qualquer cancelamento,
  // para não ficar dizendo "confirmado" ao lado de um item cancelado.
  const [mostrarAvisoCriado, setMostrarAvisoCriado] = useState(
    estado?.criado === true || estado?.remarcado === true,
  );

  const consulta = useQuery({ queryKey: ['agendamentos'], queryFn: listarMeusAgendamentos });
  const consultaConfig = useQuery({ queryKey: ['configuracoes'], queryFn: buscarConfiguracoes });

  const mutacao = useMutation({
    mutationFn: cancelarAgendamento,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['agendamentos'] });
      setParaCancelar(null);
      setMostrarAvisoCriado(false);
    },
  });

  function fecharCancelamento() {
    setParaCancelar(null);
    mutacao.reset();
  }

  const { proximos, historico } = separarProximosEHistorico(consulta.data ?? []);
  const antecedenciaMin = consultaConfig.data?.min_cancel_notice_min ?? 0;

  return (
    <div className="flex flex-col gap-6">
      <h1 className="titulo text-4xl">{t.cliente.abaAgendamentos}</h1>

      {mostrarAvisoCriado ? (
        <p
          role="status"
          className="flex items-center gap-2 rounded-md bg-success px-4 py-3 font-medium text-on-status"
        >
          <CircleCheck className="size-5 shrink-0" aria-hidden />
          {estado?.remarcado ? t.cliente.agendamentoRemarcado : t.cliente.agendamentoCriado}
        </p>
      ) : null}

      {consulta.isPending ? <SkeletonLista itens={3} altura={140} /> : null}

      {consulta.isError ? (
        <ErrorState
          mensagem={t.cliente.agendamentosErro}
          aoTentarDeNovo={() => void consulta.refetch()}
        />
      ) : null}

      {consulta.data && consulta.data.length === 0 ? (
        <EmptyState
          icone={CalendarClock}
          titulo={t.cliente.agendamentosVazioTitulo}
          texto={t.cliente.agendamentosVazioTexto}
        >
          <Link to="/app" className={classesDoBotao('primario', false)}>
            {t.publico.botaoAgendar}
          </Link>
        </EmptyState>
      ) : null}

      {[
        { titulo: t.cliente.agendamentosTituloProximos, itens: proximos },
        { titulo: t.cliente.agendamentosTituloHistorico, itens: historico },
      ].map((secao) =>
        secao.itens.length > 0 ? (
          <section key={secao.titulo} className="flex flex-col gap-3">
            <h2 className="text-sm font-medium tracking-wide text-muted uppercase">
              {secao.titulo}
            </h2>
            <ul className="flex flex-col gap-3">
              {secao.itens.map((a) => (
                <li key={a.id}>
                  <ItemAgendamento
                    agendamento={a}
                    antecedenciaMin={antecedenciaMin}
                    aoCancelar={setParaCancelar}
                  />
                </li>
              ))}
            </ul>
          </section>
        ) : null,
      )}

      <Dialogo
        aberto={paraCancelar !== null}
        aoFechar={fecharCancelamento}
        titulo={t.cliente.cancelarAgendamentoTitulo}
      >
        {paraCancelar ? (
          <div className="flex flex-col gap-3">
            <p className="text-muted">{t.cliente.cancelarAgendamentoTexto}</p>
            {mutacao.isError ? (
              <p role="alert" className="text-sm text-error">
                {mensagemDeErroAgendamento(mutacao.error)}
              </p>
            ) : null}
            <Button
              variante="perigo"
              onClick={() => mutacao.mutate(paraCancelar.id)}
              carregando={mutacao.isPending}
            >
              {t.cliente.cancelarAgendamentoConfirmar}
            </Button>
            <Button variante="secundario" onClick={fecharCancelamento} disabled={mutacao.isPending}>
              {t.cliente.cancelarAgendamentoVoltar}
            </Button>
          </div>
        ) : null}
      </Dialogo>
    </div>
  );
}
