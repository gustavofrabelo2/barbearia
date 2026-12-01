import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  Dimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  ScrollView,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { brand, images } from '@/brand';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { t } from '@/strings/pt-BR';
import { useTheme } from '@/theme';

const { width: LARGURA_TELA } = Dimensions.get('window');
const QTD_SLIDES = 1 + brand.boasVindas.onboarding.length;

/** Primeiro slide: logo + título/subtítulo da marca. */
function SlideDeBoasVindas() {
  const { colors, fonts, fontSize, spacing, headingLetterSpacing, headingUppercase } = useTheme();
  return (
    <View style={{ width: LARGURA_TELA, alignItems: 'center', justifyContent: 'center', padding: spacing.xl }}>
      <Image source={images.logo} style={{ width: 120, height: 120 }} contentFit="contain" accessible={false} />
      <AppText
        accessibilityRole="header"
        centralizado
        style={{
          color: colors.text,
          fontFamily: fonts.heading,
          fontSize: fontSize.display,
          letterSpacing: headingLetterSpacing,
          textTransform: headingUppercase ? 'uppercase' : 'none',
          marginTop: spacing.lg,
        }}
      >
        {brand.boasVindas.titulo}
      </AppText>
      <AppText cor="textMuted" centralizado style={{ marginTop: spacing.sm }}>
        {brand.boasVindas.subtitulo}
      </AppText>
    </View>
  );
}

/** Slides seguintes: um recurso do app por vez. */
function SlideDeTexto({ titulo, texto }: { titulo: string; texto: string }) {
  const { colors, spacing } = useTheme();
  return (
    <View style={{ width: LARGURA_TELA, alignItems: 'center', justifyContent: 'center', padding: spacing.xl }}>
      <View
        style={{
          width: 72,
          height: 72,
          borderRadius: 36,
          backgroundColor: colors.surfaceAlt,
          marginBottom: spacing.lg,
        }}
      />
      <AppText variante="titulo" centralizado>
        {titulo}
      </AppText>
      <AppText cor="textMuted" centralizado style={{ marginTop: spacing.sm }}>
        {texto}
      </AppText>
    </View>
  );
}

export default function Onboarding() {
  const { colors, spacing } = useTheme();
  const [slideAtual, setSlideAtual] = useState(0);

  function aoTerminarDeRolar(evento: NativeSyntheticEvent<NativeScrollEvent>) {
    const indice = Math.round(evento.nativeEvent.contentOffset.x / LARGURA_TELA);
    setSlideAtual(indice);
  }

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={aoTerminarDeRolar}
        style={{ flex: 1 }}
      >
        <SlideDeBoasVindas />
        {brand.boasVindas.onboarding.map((slide) => (
          <SlideDeTexto key={slide.titulo} titulo={slide.titulo} texto={slide.texto} />
        ))}
      </ScrollView>

      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, marginBottom: spacing.md }}>
        {Array.from({ length: QTD_SLIDES }, (_, indice) => (
          <View
            key={indice}
            style={{
              width: indice === slideAtual ? 20 : 6,
              height: 6,
              borderRadius: 3,
              backgroundColor: indice === slideAtual ? colors.primary : colors.border,
            }}
          />
        ))}
      </View>

      <View style={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.lg, gap: spacing.sm }}>
        <Button titulo={t.auth.botaoCriarConta} onPress={() => router.push('/(auth)/cadastro')} />
        <Button
          titulo={t.auth.botaoJaTenhoConta}
          variante="fantasma"
          onPress={() => router.push('/(auth)/entrar')}
        />
      </View>
    </SafeAreaView>
  );
}
