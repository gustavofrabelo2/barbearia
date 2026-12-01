import { View } from 'react-native';

import { useTheme } from '@/theme';

import { AppText } from './AppText';

export type TomDoBadge = 'neutro' | 'destaque' | 'sucesso' | 'erro' | 'aviso';

export interface BadgeProps {
  texto: string;
  tom?: TomDoBadge;
}

/** Etiqueta pequena de status (ex.: "Confirmado", "Assinante"). */
export function Badge({ texto, tom = 'neutro' }: BadgeProps) {
  const { colors, radius, spacing } = useTheme();

  const cores = {
    neutro: { fundo: colors.surfaceAlt, texto: 'textMuted', borda: colors.border },
    destaque: { fundo: colors.primary, texto: 'onPrimary', borda: colors.primary },
    sucesso: { fundo: colors.success, texto: 'onStatus', borda: colors.success },
    erro: { fundo: colors.error, texto: 'onStatus', borda: colors.error },
    aviso: { fundo: colors.warning, texto: 'onStatus', borda: colors.warning },
  } as const;
  const cor = cores[tom];

  return (
    <View
      style={{
        alignSelf: 'flex-start',
        paddingHorizontal: spacing.sm,
        paddingVertical: 3,
        borderRadius: radius.full,
        borderWidth: 1,
        borderColor: cor.borda,
        backgroundColor: cor.fundo,
      }}
    >
      <AppText variante="rotulo" cor={cor.texto} maxFontSizeMultiplier={1.4}>
        {texto}
      </AppText>
    </View>
  );
}
