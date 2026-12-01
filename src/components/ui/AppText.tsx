import type { ThemeColors } from '@brands/types';
import { Text, type TextProps, type TextStyle } from 'react-native';

import { useTheme } from '@/theme';

export type VarianteTexto =
  | 'display'
  | 'titulo'
  | 'subtitulo'
  | 'corpo'
  | 'corpoForte'
  | 'legenda'
  | 'rotulo';

export interface AppTextProps extends TextProps {
  variante?: VarianteTexto;
  /** Nome de uma cor do tema (padrão: text) */
  cor?: keyof ThemeColors;
  centralizado?: boolean;
}

/**
 * Texto padrão do app. Usa as fontes e cores da marca e respeita o tamanho de
 * fonte escolhido pelo usuário nas configurações do aparelho (acessibilidade).
 */
export function AppText({
  variante = 'corpo',
  cor = 'text',
  centralizado,
  style,
  ...resto
}: AppTextProps) {
  const { colors, fonts, fontSize, headingLetterSpacing, headingUppercase } = useTheme();

  const titulo: TextStyle = {
    fontFamily: fonts.heading,
    letterSpacing: headingLetterSpacing,
    textTransform: headingUppercase ? 'uppercase' : 'none',
  };

  const estilos: Record<VarianteTexto, TextStyle> = {
    display: { ...titulo, fontSize: fontSize.display, lineHeight: fontSize.display * 1.05 },
    titulo: { ...titulo, fontSize: fontSize.xxl, lineHeight: fontSize.xxl * 1.1 },
    subtitulo: { ...titulo, fontSize: fontSize.xl, lineHeight: fontSize.xl * 1.15 },
    corpo: { fontFamily: fonts.body, fontSize: fontSize.md, lineHeight: fontSize.md * 1.45 },
    corpoForte: { fontFamily: fonts.bodyBold, fontSize: fontSize.md, lineHeight: fontSize.md * 1.45 },
    legenda: { fontFamily: fonts.body, fontSize: fontSize.sm, lineHeight: fontSize.sm * 1.4 },
    rotulo: {
      fontFamily: fonts.bodyMedium,
      fontSize: fontSize.xs,
      lineHeight: fontSize.xs * 1.4,
      letterSpacing: 0.6,
      textTransform: 'uppercase',
    },
  };

  const ehTitulo = variante === 'display' || variante === 'titulo' || variante === 'subtitulo';

  return (
    <Text
      accessibilityRole={ehTitulo ? 'header' : undefined}
      // Deixa a fonte crescer com a configuração do aparelho, com um teto para não quebrar o layout.
      maxFontSizeMultiplier={ehTitulo ? 1.4 : 1.8}
      style={[
        { color: colors[cor] },
        estilos[variante],
        centralizado ? { textAlign: 'center' } : null,
        style,
      ]}
      {...resto}
    />
  );
}
