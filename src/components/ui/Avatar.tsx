import { Image } from 'expo-image';
import { View } from 'react-native';

import { iniciais } from '@/lib/formato';
import { useTheme } from '@/theme';

import { AppText } from './AppText';

export interface AvatarProps {
  nome: string | null | undefined;
  url?: string | null;
  tamanho?: number;
}

/** Foto redonda; sem foto, mostra as iniciais do nome. */
export function Avatar({ nome, url, tamanho = 48 }: AvatarProps) {
  const { colors, fonts } = useTheme();

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={nome ?? undefined}
      style={{
        width: tamanho,
        height: tamanho,
        borderRadius: tamanho / 2,
        backgroundColor: colors.surfaceAlt,
        borderWidth: 1,
        borderColor: colors.border,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}
    >
      {url ? (
        <Image source={{ uri: url }} style={{ width: tamanho, height: tamanho }} contentFit="cover" />
      ) : (
        <AppText
          cor="primary"
          maxFontSizeMultiplier={1}
          style={{ fontFamily: fonts.bodyBold, fontSize: tamanho * 0.36 }}
        >
          {iniciais(nome)}
        </AppText>
      )}
    </View>
  );
}
