import { Eye, EyeOff } from 'lucide-react-native';
import { useState, type ComponentPropsWithRef } from 'react';
import { Pressable, TextInput, type TextInputProps, View } from 'react-native';

import { t } from '@/strings/pt-BR';
import { useTheme } from '@/theme';

import { AppText } from './AppText';

export interface InputProps extends TextInputProps {
  rotulo: string;
  erro?: string;
  dica?: string;
  /** Campo de senha: esconde o texto e mostra o botão de exibir/ocultar */
  senha?: boolean;
  ref?: ComponentPropsWithRef<typeof TextInput>['ref'];
}

export function Input({ rotulo, erro, dica, senha = false, style, ref, ...resto }: InputProps) {
  const { colors, radius, spacing, fonts, fontSize } = useTheme();
  const [focado, setFocado] = useState(false);
  const [oculto, setOculto] = useState(senha);

  const corDaBorda = erro ? colors.error : focado ? colors.primary : colors.border;

  return (
    <View style={{ gap: spacing.xs }}>
      <AppText variante="legenda" cor="textMuted">
        {rotulo}
      </AppText>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          minHeight: 52,
          borderWidth: 1,
          borderColor: corDaBorda,
          borderRadius: radius.md,
          backgroundColor: colors.surfaceAlt,
          paddingHorizontal: spacing.md,
        }}
      >
        <TextInput
          ref={ref}
          accessibilityLabel={rotulo}
          accessibilityHint={erro ?? dica}
          placeholderTextColor={colors.textMuted}
          selectionColor={colors.primary}
          secureTextEntry={oculto}
          maxFontSizeMultiplier={1.6}
          onFocus={(evento) => {
            setFocado(true);
            resto.onFocus?.(evento);
          }}
          onBlur={(evento) => {
            setFocado(false);
            resto.onBlur?.(evento);
          }}
          style={[
            {
              flex: 1,
              color: colors.text,
              fontFamily: fonts.body,
              fontSize: fontSize.md,
              paddingVertical: spacing.sm,
            },
            style,
          ]}
          {...resto}
        />
        {senha ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={oculto ? t.comum.mostrarSenha : t.comum.ocultarSenha}
            onPress={() => setOculto((valor) => !valor)}
            hitSlop={12}
            style={{ minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }}
          >
            {oculto ? (
              <Eye size={20} color={colors.textMuted} />
            ) : (
              <EyeOff size={20} color={colors.textMuted} />
            )}
          </Pressable>
        ) : null}
      </View>
      {erro ? (
        <AppText variante="legenda" cor="error" accessibilityLiveRegion="polite">
          {erro}
        </AppText>
      ) : dica ? (
        <AppText variante="legenda" cor="textMuted">
          {dica}
        </AppText>
      ) : null}
    </View>
  );
}
