import { Check } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { vibrar } from '@/lib/haptics';
import { useTheme } from '@/theme';

import { AppText } from './AppText';

export interface CheckboxProps {
  marcado: boolean;
  aoAlternar: (valor: boolean) => void;
  /** Rótulo ao lado da caixa. */
  children: ReactNode;
  erro?: string;
}

/** Caixa de marcar com rótulo ao lado. Uso: aceite de termos, preferências. */
export function Checkbox({ marcado, aoAlternar, children, erro }: CheckboxProps) {
  const { colors, radius, spacing } = useTheme();

  return (
    <View style={{ gap: spacing.xs }}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: marcado }}
        onPress={() => {
          vibrar.selecao();
          aoAlternar(!marcado);
        }}
        style={{
          flexDirection: 'row',
          alignItems: 'flex-start',
          gap: spacing.sm,
          minHeight: 44,
          paddingVertical: spacing.xs,
        }}
      >
        <View
          style={{
            width: 22,
            height: 22,
            marginTop: 2,
            borderRadius: radius.sm,
            borderWidth: 1,
            borderColor: erro ? colors.error : marcado ? colors.primary : colors.border,
            backgroundColor: marcado ? colors.primary : 'transparent',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {marcado ? <Check size={14} color={colors.onPrimary} /> : null}
        </View>
        <View style={{ flex: 1 }}>{children}</View>
      </Pressable>
      {erro ? (
        <AppText variante="legenda" cor="error">
          {erro}
        </AppText>
      ) : null}
    </View>
  );
}
