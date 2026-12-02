import { useMutation, useQuery } from '@tanstack/react-query';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { sair } from '@/features/auth/api';
import { useSessao } from '@/features/auth/sessao';
import { buscarMeuPerfil } from '@/features/perfil/api';
import { formatarTelefone } from '@/lib/formato';
import { t } from '@/strings/pt-BR';
import { useTheme } from '@/theme';

export default function Perfil() {
  const { spacing } = useTheme();
  const sessao = useSessao();
  const userId = sessao?.user.id;

  const consulta = useQuery({
    queryKey: ['perfil', userId],
    queryFn: () => buscarMeuPerfil(userId ?? ''),
    enabled: !!userId,
  });
  const mutacaoSair = useMutation({ mutationFn: sair });

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top', 'left', 'right']}>
      <View style={{ padding: spacing.lg, gap: spacing.lg, flex: 1 }}>
        <AppText variante="titulo">{t.cliente.abaPerfil}</AppText>

        {consulta.isPending ? (
          <View style={{ alignItems: 'center', gap: spacing.sm }}>
            <Skeleton largura={72} altura={72} raio={36} />
            <Skeleton largura={160} altura={18} />
          </View>
        ) : null}

        {consulta.isError ? (
          <ErrorState mensagem={t.cliente.perfilErro} aoTentarDeNovo={() => consulta.refetch()} />
        ) : null}

        {consulta.data ? (
          <View style={{ alignItems: 'center', gap: spacing.sm }}>
            <Avatar nome={consulta.data.full_name} url={consulta.data.avatar_url} tamanho={72} />
            <AppText variante="subtitulo">{consulta.data.full_name}</AppText>
            <AppText cor="textMuted">{consulta.data.email}</AppText>
            <AppText cor="textMuted">
              {consulta.data.phone ? formatarTelefone(consulta.data.phone) : t.cliente.perfilSemTelefone}
            </AppText>
          </View>
        ) : null}

        <View style={{ flex: 1 }} />

        <Button
          titulo={t.cliente.botaoSair}
          variante="secundario"
          onPress={() => mutacaoSair.mutate()}
          carregando={mutacaoSair.isPending}
        />
      </View>
    </SafeAreaView>
  );
}
