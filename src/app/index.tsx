import { useMutation } from '@tanstack/react-query';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { sair } from '@/features/auth/api';
import { useSessao } from '@/features/auth/sessao';
import { t } from '@/strings/pt-BR';
import { useTheme } from '@/theme';

/**
 * Tela temporária pós-login. As áreas de cliente, barbeiro e admin
 * (src/app/(cliente|barbeiro|admin)) chegam nas próximas fases.
 */
export default function TelaInicial() {
  const { colors, spacing } = useTheme();
  const sessao = useSessao();
  const mutacaoSair = useMutation({ mutationFn: sair });

  return (
    <SafeAreaView
      style={{
        flex: 1,
        backgroundColor: colors.background,
        padding: spacing.lg,
        justifyContent: 'center',
        gap: spacing.md,
      }}
    >
      <AppText variante="titulo" centralizado>
        {t.auth.logadoTitulo}
      </AppText>
      <AppText cor="textMuted" centralizado>
        {sessao?.user.email}
      </AppText>
      <AppText cor="textMuted" centralizado>
        {t.auth.logadoTexto}
      </AppText>
      <View style={{ marginTop: spacing.lg }}>
        <Button
          titulo={t.auth.botaoSair}
          variante="secundario"
          onPress={() => mutacaoSair.mutate()}
          carregando={mutacaoSair.isPending}
        />
      </View>
    </SafeAreaView>
  );
}
