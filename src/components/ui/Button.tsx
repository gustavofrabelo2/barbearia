import type { LucideIcon } from 'lucide-react-native';
import { ActivityIndicator, Pressable, type StyleProp, View, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { vibrar } from '@/lib/haptics';
import { useTheme } from '@/theme';

import { AppText } from './AppText';

const PressableAnimado = Animated.createAnimatedComponent(Pressable);

export interface ButtonProps {
  titulo: string;
  onPress: () => void;
  variante?: 'primario' | 'secundario' | 'fantasma' | 'perigo';
  tamanho?: 'md' | 'lg';
  icone?: LucideIcon;
  carregando?: boolean;
  desabilitado?: boolean;
  /** Ocupa a largura toda (padrão: true) */
  larguraTotal?: boolean;
  /** Descrição extra para leitor de tela */
  dica?: string;
  style?: StyleProp<ViewStyle>;
}

export function Button({
  titulo,
  onPress,
  variante = 'primario',
  tamanho = 'md',
  icone: Icone,
  carregando = false,
  desabilitado = false,
  larguraTotal = true,
  dica,
  style,
}: ButtonProps) {
  const { colors, radius, spacing } = useTheme();
  const escala = useSharedValue(1);
  const estiloAnimado = useAnimatedStyle(() => ({ transform: [{ scale: escala.value }] }));

  const inativo = desabilitado || carregando;

  const cores = {
    primario: { fundo: colors.primary, texto: 'onPrimary', borda: colors.primary },
    secundario: { fundo: colors.surfaceAlt, texto: 'text', borda: colors.border },
    fantasma: { fundo: 'transparent', texto: 'primary', borda: 'transparent' },
    perigo: { fundo: colors.error, texto: 'onStatus', borda: colors.error },
  } as const;
  const cor = cores[variante];

  return (
    <PressableAnimado
      accessibilityRole="button"
      accessibilityLabel={titulo}
      accessibilityHint={dica}
      accessibilityState={{ disabled: inativo, busy: carregando }}
      disabled={inativo}
      onPressIn={() => {
        // eslint-disable-next-line react-hooks/immutability -- SharedValue do Reanimated: mudar .value é a forma correta de usar, não é estado do React.
        escala.value = withTiming(0.97, { duration: 90 });
      }}
      onPressOut={() => {
        // eslint-disable-next-line react-hooks/immutability -- SharedValue do Reanimated: mudar .value é a forma correta de usar, não é estado do React.
        escala.value = withTiming(1, { duration: 140 });
      }}
      onPress={() => {
        vibrar.toque();
        onPress();
      }}
      style={[
        {
          // Alvo de toque confortável (mínimo recomendado: 44px)
          minHeight: tamanho === 'lg' ? 56 : 48,
          paddingHorizontal: spacing.lg,
          paddingVertical: spacing.sm,
          borderRadius: radius.md,
          borderWidth: 1,
          borderColor: cor.borda,
          backgroundColor: cor.fundo,
          alignItems: 'center',
          justifyContent: 'center',
          alignSelf: larguraTotal ? 'stretch' : 'flex-start',
          opacity: inativo ? 0.55 : 1,
        },
        estiloAnimado,
        style,
      ]}
    >
      {carregando ? (
        <ActivityIndicator color={colors[cor.texto]} />
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          {Icone ? <Icone size={20} color={colors[cor.texto]} /> : null}
          <AppText variante="corpoForte" cor={cor.texto} centralizado>
            {titulo}
          </AppText>
        </View>
      )}
    </PressableAnimado>
  );
}
