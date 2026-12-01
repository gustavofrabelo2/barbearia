import { useEffect } from 'react';
import { type DimensionValue, type StyleProp, View, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { t } from '@/strings/pt-BR';
import { useTheme } from '@/theme';

export interface SkeletonProps {
  largura?: DimensionValue;
  altura?: number;
  raio?: number;
  style?: StyleProp<ViewStyle>;
}

/** Bloco cinza pulsando no lugar do conteúdo enquanto ele carrega. */
export function Skeleton({ largura = '100%', altura = 16, raio, style }: SkeletonProps) {
  const { colors, radius } = useTheme();
  const opacidade = useSharedValue(0.45);

  useEffect(() => {
    // Se o usuário pediu "reduzir movimento" no aparelho, o Reanimated não anima.
    opacidade.value = withRepeat(withTiming(1, { duration: 750 }), -1, true);
  }, [opacidade]);

  const estilo = useAnimatedStyle(() => ({ opacity: opacidade.value }));

  return (
    <Animated.View
      style={[
        {
          width: largura,
          height: altura,
          borderRadius: raio ?? radius.sm,
          backgroundColor: colors.surfaceAlt,
        },
        estilo,
        style,
      ]}
    />
  );
}

/** Lista de cartões "fantasma" para telas de lista em carregamento. */
export function SkeletonLista({ itens = 3, altura = 84 }: { itens?: number; altura?: number }) {
  const { spacing, radius } = useTheme();
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={t.comum.carregando}
      style={{ gap: spacing.md }}
    >
      {Array.from({ length: itens }, (_, i) => (
        <Skeleton key={i} altura={altura} raio={radius.lg} />
      ))}
    </View>
  );
}
