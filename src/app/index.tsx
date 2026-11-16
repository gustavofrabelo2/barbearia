import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { brand, images } from '@/brand';
import { useTheme } from '@/theme';

/**
 * Tela provisória da Fase 1: prova que nome, logo, cores e fontes vêm da marca ativa.
 * Será substituída pelo fluxo de entrada (onboarding/login) na Fase 4.
 */
export default function TelaInicial() {
  const { colors, fonts, fontSize, spacing, headingLetterSpacing, headingUppercase } = useTheme();
  return (
    <SafeAreaView style={[styles.tela, { backgroundColor: colors.background, padding: spacing.lg }]}>
      <Image source={images.logo} style={styles.logo} contentFit="contain" accessible={false} />
      <Text
        accessibilityRole="header"
        style={{
          color: colors.text,
          fontFamily: fonts.heading,
          fontSize: fontSize.display,
          letterSpacing: headingLetterSpacing,
          textTransform: headingUppercase ? 'uppercase' : 'none',
          textAlign: 'center',
          marginTop: spacing.lg,
        }}
      >
        {brand.boasVindas.titulo}
      </Text>
      <Text
        style={{
          color: colors.textMuted,
          fontFamily: fonts.body,
          fontSize: fontSize.md,
          textAlign: 'center',
          marginTop: spacing.sm,
        }}
      >
        {brand.boasVindas.subtitulo}
      </Text>
      <View
        style={{
          marginTop: spacing.xl,
          height: 4,
          width: 64,
          borderRadius: 2,
          backgroundColor: colors.primary,
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  logo: { width: 120, height: 120 },
});
