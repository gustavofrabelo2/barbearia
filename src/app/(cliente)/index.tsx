import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Scissors } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState, ErrorState } from '@/components/ui/EmptyState';
import { SkeletonLista } from '@/components/ui/Skeleton';
import { listarServicos } from '@/features/servicos/api';
import { formatarDuracao, formatarPreco } from '@/lib/formato';
import { t } from '@/strings/pt-BR';
import { useTheme } from '@/theme';

export default function Inicio() {
  const { colors, spacing } = useTheme();
  const [selecionados, setSelecionados] = useState<string[]>([]);
  const consulta = useQuery({ queryKey: ['servicos'], queryFn: listarServicos });

  function alternar(id: string) {
    setSelecionados((atual) => (atual.includes(id) ? atual.filter((x) => x !== id) : [...atual, id]));
  }

  const servicosEscolhidos = (consulta.data ?? []).filter((s) => selecionados.includes(s.id));
  const duracaoTotal = servicosEscolhidos.reduce((soma, s) => soma + s.duration_min, 0);
  const precoTotal = servicosEscolhidos.reduce((soma, s) => soma + s.price_cents, 0);

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xl }}>
        <AppText variante="titulo">{t.cliente.inicioTitulo}</AppText>

        {consulta.isPending ? <SkeletonLista itens={4} altura={76} /> : null}

        {consulta.isError ? (
          <ErrorState mensagem={t.cliente.inicioErroServicos} aoTentarDeNovo={() => consulta.refetch()} />
        ) : null}

        {consulta.data && consulta.data.length === 0 ? (
          <EmptyState
            icone={Scissors}
            titulo={t.cliente.inicioSemServicosTitulo}
            texto={t.cliente.inicioSemServicosTexto}
          />
        ) : null}

        {consulta.data?.map((servico) => (
          <Card
            key={servico.id}
            onPress={() => alternar(servico.id)}
            selecionado={selecionados.includes(servico.id)}
            rotuloAcessivel={servico.name}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
              <View style={{ flex: 1, gap: 4 }}>
                <AppText variante="corpoForte">{servico.name}</AppText>
                {servico.description ? (
                  <AppText cor="textMuted" variante="legenda">
                    {servico.description}
                  </AppText>
                ) : null}
              </View>
              <View style={{ alignItems: 'flex-end', gap: 4 }}>
                <AppText variante="corpoForte" cor="primary">
                  {formatarPreco(servico.price_cents)}
                </AppText>
                <AppText variante="legenda" cor="textMuted">
                  {formatarDuracao(servico.duration_min)}
                </AppText>
              </View>
            </View>
          </Card>
        ))}
      </ScrollView>

      {selecionados.length > 0 ? (
        <View
          style={{
            padding: spacing.lg,
            borderTopWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.surface,
            gap: spacing.sm,
          }}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <AppText cor="textMuted">{t.cliente.resumoDuracao}</AppText>
            <AppText variante="corpoForte">{formatarDuracao(duracaoTotal)}</AppText>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <AppText cor="textMuted">{t.cliente.resumoTotal}</AppText>
            <AppText variante="corpoForte" cor="primary">
              {formatarPreco(precoTotal)}
            </AppText>
          </View>
          <Button
            titulo={t.cliente.botaoContinuar}
            onPress={() =>
              router.push({ pathname: '/(cliente)/agendar', params: { servicos: selecionados.join(',') } })
            }
          />
        </View>
      ) : null}
    </SafeAreaView>
  );
}
