import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarClock } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { Badge, type TomDoBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState, ErrorState } from '@/components/ui/EmptyState';
import { Sheet } from '@/components/ui/Sheet';
import { SkeletonLista } from '@/components/ui/Skeleton';
import { cancelarAgendamento, listarMeusAgendamentos } from '@/features/agendamentos/api';
import { mensagemDeErroAgendamento } from '@/features/agendamentos/erros';
import { buscarConfiguracoes } from '@/features/config/api';
import { separarProximosEHistorico, type AgendamentoCompleto } from '@/lib/agendamentos';
import { formatarDataLonga, formatarHora, formatarPreco } from '@/lib/formato';
import { podeAlterar } from '@/lib/horarios';
import { t } from '@/strings/pt-BR';
import { useTheme } from '@/theme';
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

export default function Agendamentos() {
  const { spacing } = useTheme();
  const queryClient = useQueryClient();
  const [paraCancelar, setParaCancelar] = useState<AgendamentoCompleto | null>(null);

  const consulta = useQuery({ queryKey: ['agendamentos'], queryFn: listarMeusAgendamentos });
  const consultaConfig = useQuery({ queryKey: ['configuracoes'], queryFn: buscarConfiguracoes });

  const mutacao = useMutation({
    mutationFn: cancelarAgendamento,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['agendamentos'] });
      setParaCancelar(null);
    },
  });

  const { proximos, historico } = separarProximosEHistorico(consulta.data ?? []);
  const antecedenciaMin = consultaConfig.data?.min_cancel_notice_min ?? 0;

  function Item({ agendamento }: { agendamento: AgendamentoCompleto }) {
    const podeCancelar = agendamento.status === 'agendado' && podeAlterar(agendamento.startsAt, antecedenciaMin);
    return (
      <Card>
        <View style={{ gap: spacing.sm }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <View style={{ gap: 2, flex: 1 }}>
              <AppText variante="corpoForte">{formatarDataLonga(agendamento.startsAt)}</AppText>
              <AppText cor="textMuted">{formatarHora(agendamento.startsAt)}</AppText>
            </View>
            <Badge texto={TEXTO_DO_STATUS[agendamento.status]} tom={TOM_DO_STATUS[agendamento.status]} />
          </View>

          <AppText cor="textMuted" variante="legenda">
            {agendamento.servicos.map((s) => s.nome).join(', ')}
            {agendamento.barberNome ? ` · ${agendamento.barberNome}` : ''}
          </AppText>

          <AppText variante="corpoForte" cor="primary">
            {formatarPreco(agendamento.totalPriceCents)}
          </AppText>

          {agendamento.status === 'agendado' ? (
            podeCancelar ? (
              <Button
                titulo={t.cliente.botaoCancelarAgendamento}
                variante="secundario"
                onPress={() => setParaCancelar(agendamento)}
              />
            ) : (
              <AppText variante="legenda" cor="textMuted">
                {t.cliente.avisoAntecedenciaCancelamento}
              </AppText>
            )
          ) : null}
        </View>
      </Card>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xl }}>
        <AppText variante="titulo">{t.cliente.abaAgendamentos}</AppText>

        {consulta.isPending ? <SkeletonLista itens={3} altura={120} /> : null}

        {consulta.isError ? (
          <ErrorState mensagem={t.cliente.agendamentosErro} aoTentarDeNovo={() => consulta.refetch()} />
        ) : null}

        {consulta.data && consulta.data.length === 0 ? (
          <EmptyState
            icone={CalendarClock}
            titulo={t.cliente.agendamentosVazioTitulo}
            texto={t.cliente.agendamentosVazioTexto}
          />
        ) : null}

        {proximos.length > 0 ? (
          <View style={{ gap: spacing.md }}>
            <AppText variante="rotulo" cor="textMuted">
              {t.cliente.agendamentosTituloProximos}
            </AppText>
            {proximos.map((a) => (
              <Item key={a.id} agendamento={a} />
            ))}
          </View>
        ) : null}

        {historico.length > 0 ? (
          <View style={{ gap: spacing.md }}>
            <AppText variante="rotulo" cor="textMuted">
              {t.cliente.agendamentosTituloHistorico}
            </AppText>
            {historico.map((a) => (
              <Item key={a.id} agendamento={a} />
            ))}
          </View>
        ) : null}
      </ScrollView>

      <Sheet
        visivel={paraCancelar !== null}
        aoFechar={() => setParaCancelar(null)}
        titulo={t.cliente.cancelarAgendamentoTitulo}
      >
        {paraCancelar ? (
          <View style={{ gap: spacing.md }}>
            <AppText cor="textMuted">{t.cliente.cancelarAgendamentoTexto}</AppText>
            {mutacao.isError ? <AppText cor="error">{mensagemDeErroAgendamento(mutacao.error)}</AppText> : null}
            <Button
              titulo={t.cliente.cancelarAgendamentoConfirmar}
              variante="perigo"
              onPress={() => mutacao.mutate(paraCancelar.id)}
              carregando={mutacao.isPending}
            />
            <Button
              titulo={t.cliente.cancelarAgendamentoVoltar}
              variante="secundario"
              onPress={() => setParaCancelar(null)}
              desabilitado={mutacao.isPending}
            />
          </View>
        ) : null}
      </Sheet>
    </SafeAreaView>
  );
}
