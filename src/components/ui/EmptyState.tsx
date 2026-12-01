import { CircleAlert, type LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';

import { t } from '@/strings/pt-BR';
import { useTheme } from '@/theme';

import { AppText } from './AppText';
import { Button } from './Button';

export interface EmptyStateProps {
  icone: LucideIcon;
  titulo: string;
  texto?: string;
  /** Botão opcional (ex.: "Agendar agora") */
  acao?: { titulo: string; onPress: () => void };
}

/** Tela/trecho vazio: explica o que falta e, se fizer sentido, oferece uma ação. */
export function EmptyState({ icone: Icone, titulo, texto, acao }: EmptyStateProps) {
  const { colors, spacing } = useTheme();
  return (
    <View style={{ alignItems: 'center', paddingVertical: spacing.xl, gap: spacing.sm }}>
      <View
        style={{
          width: 72,
          height: 72,
          borderRadius: 36,
          backgroundColor: colors.surfaceAlt,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: spacing.sm,
        }}
      >
        <Icone size={30} color={colors.primary} />
      </View>
      <AppText variante="subtitulo" centralizado>
        {titulo}
      </AppText>
      {texto ? (
        <AppText cor="textMuted" centralizado style={{ maxWidth: 320 }}>
          {texto}
        </AppText>
      ) : null}
      {acao ? (
        <Button
          titulo={acao.titulo}
          onPress={acao.onPress}
          larguraTotal={false}
          style={{ marginTop: spacing.md, alignSelf: 'center' }}
        />
      ) : null}
    </View>
  );
}

/** Estado de erro padrão, com botão de tentar de novo. */
export function ErrorState({ mensagem, aoTentarDeNovo }: { mensagem?: string; aoTentarDeNovo?: () => void }) {
  return (
    <EmptyState
      icone={CircleAlert}
      titulo={t.erros.tituloGenerico}
      texto={mensagem ?? t.erros.generico}
      acao={aoTentarDeNovo ? { titulo: t.comum.tentarDeNovo, onPress: aoTentarDeNovo } : undefined}
    />
  );
}
