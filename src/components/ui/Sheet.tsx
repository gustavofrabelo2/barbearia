import { X } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, View } from 'react-native';
import Animated, { FadeIn, SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { t } from '@/strings/pt-BR';
import { useTheme } from '@/theme';

import { AppText } from './AppText';

export interface SheetProps {
  visivel: boolean;
  aoFechar: () => void;
  titulo: string;
  children: ReactNode;
}

/** Painel que sobe da parte de baixo da tela (bottom sheet). */
export function Sheet({ visivel, aoFechar, titulo, children }: SheetProps) {
  const { colors, radius, spacing } = useTheme();
  const margens = useSafeAreaInsets();

  return (
    <Modal
      visible={visivel}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={aoFechar}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1, justifyContent: 'flex-end' }}
      >
        <Animated.View
          entering={FadeIn.duration(160)}
          style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.comum.fechar}
            onPress={aoFechar}
            style={{ flex: 1, backgroundColor: colors.overlay }}
          />
        </Animated.View>

        <Animated.View
          entering={SlideInDown.duration(240)}
          accessibilityViewIsModal
          style={{
            maxHeight: '88%',
            backgroundColor: colors.surface,
            borderTopLeftRadius: radius.lg,
            borderTopRightRadius: radius.lg,
            borderWidth: 1,
            borderBottomWidth: 0,
            borderColor: colors.border,
            paddingBottom: margens.bottom + spacing.md,
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingLeft: spacing.lg,
              paddingRight: spacing.sm,
              paddingTop: spacing.sm,
            }}
          >
            <AppText variante="subtitulo" style={{ flex: 1 }}>
              {titulo}
            </AppText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.comum.fechar}
              onPress={aoFechar}
              style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}
            >
              <X size={22} color={colors.textMuted} />
            </Pressable>
          </View>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm, gap: spacing.md }}
          >
            {children}
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
