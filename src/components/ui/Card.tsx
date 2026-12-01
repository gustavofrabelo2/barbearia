import type { ReactNode } from 'react';
import { Pressable, type StyleProp, View, type ViewStyle } from 'react-native';

import { vibrar } from '@/lib/haptics';
import { useTheme } from '@/theme';

export interface CardProps {
  children: ReactNode;
  /** Se informado, o cartão vira um botão */
  onPress?: () => void;
  /** Texto lido pelo leitor de tela quando o cartão é clicável */
  rotuloAcessivel?: string;
  /** Destaca com a cor da marca (item selecionado) */
  selecionado?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function Card({ children, onPress, rotuloAcessivel, selecionado = false, style }: CardProps) {
  const { colors, radius, spacing } = useTheme();

  const base: ViewStyle = {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: selecionado ? 2 : 1,
    borderColor: selecionado ? colors.primary : colors.border,
    padding: spacing.md,
  };

  if (!onPress) {
    return <View style={[base, style]}>{children}</View>;
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={rotuloAcessivel}
      accessibilityState={{ selected: selecionado }}
      onPress={() => {
        vibrar.selecao();
        onPress();
      }}
      style={({ pressed }) => [base, { opacity: pressed ? 0.8 : 1, minHeight: 44 }, style]}
    >
      {children}
    </Pressable>
  );
}
