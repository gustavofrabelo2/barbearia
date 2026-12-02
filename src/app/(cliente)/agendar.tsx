import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { CalendarX } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { brand } from '@/brand';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { EmptyState, ErrorState } from '@/components/ui/EmptyState';
import { Sheet } from '@/components/ui/Sheet';
import { SkeletonLista } from '@/components/ui/Skeleton';
import { buscarHorarios, criarAgendamento } from '@/features/agendamentos/api';
import { mensagemDeErroAgendamento } from '@/features/agendamentos/erros';
import { listarServicos } from '@/features/servicos/api';
import { dataLocal, formatarDataLonga, formatarDuracao, formatarHora, formatarPreco, proximosDias } from '@/lib/formato';
import { agruparPorPeriodo, unirHorarios, type HorarioDaGrade, type Periodo } from '@/lib/horarios';
import { t } from '@/strings/pt-BR';
import { useTheme } from '@/theme';

const DIAS_VISIVEIS = 14;

const TITULO_PERIODO: Record<Periodo, string> = {
  manha: t.cliente.agendarPeriodoManha,
  tarde: t.cliente.agendarPeriodoTarde,
  noite: t.cliente.agendarPeriodoNoite,
};

export default function Agendar() {
  const { colors, radius, spacing } = useTheme();
  const queryClient = useQueryClient();
  const { servicos: servicosParam } = useLocalSearchParams<{ servicos: string }>();
  const servicoIds = useMemo(() => (servicosParam ?? '').split(',').filter(Boolean), [servicosParam]);

  const dias = useMemo(() => proximosDias(DIAS_VISIVEIS), []);
  const [diaEscolhido, setDiaEscolhido] = useState(dataLocal());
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
      router.replace('/(cliente)/agendamentos');
    },
    onError: () => {
      // O horário pode ter sido ocupado por outra pessoa; atualiza a grade.
      void queryClient.invalidateQueries({ queryKey: ['horarios', servicoIds, diaEscolhido] });
    },
  });

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top', 'left', 'right']}>
      <View style={{ padding: spacing.lg, gap: spacing.md }}>
        <AppText variante="titulo">{t.cliente.agendarTitulo}</AppText>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
          {dias.map((dia) => {
            const selecionado = dia.iso === diaEscolhido;
            return (
              <Pressable
                key={dia.iso}
                accessibilityRole="button"
                accessibilityState={{ selected: selecionado }}
                onPress={() => setDiaEscolhido(dia.iso)}
                style={{
                  width: 56,
                  paddingVertical: spacing.sm,
                  borderRadius: radius.md,
                  borderWidth: 1,
                  borderColor: selecionado ? colors.primary : colors.border,
                  backgroundColor: selecionado ? colors.primary : colors.surface,
                  alignItems: 'center',
                }}
              >
                <AppText variante="legenda" cor={selecionado ? 'onPrimary' : 'textMuted'}>
                  {dia.diaSemanaCurto}
                </AppText>
                <AppText variante="corpoForte" cor={selecionado ? 'onPrimary' : 'text'}>
                  {dia.dia}
                </AppText>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xl }}
      >
        {consultaHorarios.isPending ? <SkeletonLista itens={3} altura={48} /> : null}

        {consultaHorarios.isError ? (
          <ErrorState mensagem={t.cliente.agendarErroHorarios} aoTentarDeNovo={() => consultaHorarios.refetch()} />
        ) : null}

        {consultaHorarios.data && grupos.length === 0 ? (
          <EmptyState
            icone={CalendarX}
            titulo={t.cliente.agendarSemHorariosTitulo}
            texto={t.cliente.agendarSemHorariosTexto}
          />
        ) : null}

        {grupos.map((grupo) => (
          <View key={grupo.periodo} style={{ gap: spacing.sm }}>
            <AppText variante="rotulo" cor="textMuted">
              {TITULO_PERIODO[grupo.periodo]}
            </AppText>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
              {grupo.horarios.map((horario) => (
                <Pressable
                  key={horario.starts_at}
                  accessibilityRole="button"
                  onPress={() => setHorarioEscolhido(horario)}
                  style={{
                    paddingHorizontal: spacing.md,
                    paddingVertical: spacing.sm,
                    minWidth: 76,
                    alignItems: 'center',
                    borderRadius: radius.md,
                    borderWidth: 1,
                    borderColor: colors.border,
                    backgroundColor: colors.surface,
                  }}
                >
                  <AppText variante="corpoForte">{formatarHora(horario.starts_at)}</AppText>
                </Pressable>
              ))}
            </View>
          </View>
        ))}
      </ScrollView>

      <Sheet
        visivel={horarioEscolhido !== null}
        aoFechar={() => setHorarioEscolhido(null)}
        titulo={t.cliente.agendarResumoTitulo}
      >
        {horarioEscolhido ? (
          <View style={{ gap: spacing.md }}>
            <View style={{ gap: spacing.xs }}>
              {servicosEscolhidos.map((s) => (
                <View key={s.id} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <AppText>{s.name}</AppText>
                  <AppText cor="textMuted">{formatarPreco(s.price_cents)}</AppText>
                </View>
              ))}
            </View>

            <View style={{ borderTopWidth: 1, borderColor: colors.border, paddingTop: spacing.sm, gap: spacing.xs }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <AppText cor="textMuted">{t.cliente.agendarResumoData}</AppText>
                <AppText variante="corpoForte">{formatarDataLonga(horarioEscolhido.starts_at)}</AppText>
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <AppText cor="textMuted">{t.cliente.agendarResumoHorario}</AppText>
                <AppText variante="corpoForte">{formatarHora(horarioEscolhido.starts_at)}</AppText>
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <AppText cor="textMuted">{t.cliente.agendarResumoDuracao}</AppText>
                <AppText variante="corpoForte">{formatarDuracao(duracaoTotal)}</AppText>
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <AppText cor="textMuted">{t.cliente.agendarResumoTotal}</AppText>
                <AppText variante="corpoForte" cor="primary">
                  {formatarPreco(precoTotal)}
                </AppText>
              </View>
            </View>

            {mutacao.isError ? <AppText cor="error">{mensagemDeErroAgendamento(mutacao.error)}</AppText> : null}

            <Button
              titulo={t.cliente.botaoConfirmarAgendamento}
              onPress={() => mutacao.mutate(horarioEscolhido)}
              carregando={mutacao.isPending}
            />
          </View>
        ) : null}
      </Sheet>
    </SafeAreaView>
  );
}
