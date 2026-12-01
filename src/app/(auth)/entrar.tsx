import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { entrar } from '@/features/auth/api';
import { mensagemDeErroAuth } from '@/features/auth/erros';
import { loginSchema, type LoginForm } from '@/features/auth/validacao';
import { t } from '@/strings/pt-BR';
import { useTheme } from '@/theme';

export default function Entrar() {
  const { spacing } = useTheme();
  const { control, handleSubmit } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', senha: '' },
  });

  const mutacao = useMutation({
    mutationFn: (dados: LoginForm) => entrar(dados.email, dados.senha),
    // Sucesso: o ouvinte de sessão (src/features/auth/sessao.ts) percebe o
    // login e o layout raiz troca de tela sozinho. Nada a fazer aqui.
  });

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: 'center',
          padding: spacing.lg,
          gap: spacing.md,
        }}
      >
        <AppText variante="titulo">{t.auth.tituloEntrar}</AppText>

        <Controller
          control={control}
          name="email"
          render={({ field, fieldState }) => (
            <Input
              rotulo={t.auth.rotuloEmail}
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              erro={fieldState.error?.message}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              textContentType="emailAddress"
            />
          )}
        />

        <Controller
          control={control}
          name="senha"
          render={({ field, fieldState }) => (
            <Input
              rotulo={t.auth.rotuloSenha}
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              erro={fieldState.error?.message}
              senha
              autoComplete="password"
              textContentType="password"
            />
          )}
        />

        {mutacao.isError ? (
          <AppText cor="error">{mensagemDeErroAuth(mutacao.error)}</AppText>
        ) : null}

        <Button
          titulo={t.auth.botaoEntrar}
          onPress={handleSubmit((dados) => mutacao.mutate(dados))}
          carregando={mutacao.isPending}
        />

        <Button
          titulo={t.auth.linkIrParaCadastro}
          variante="fantasma"
          onPress={() => router.replace('/(auth)/cadastro')}
        />
      </ScrollView>
    </SafeAreaView>
  );
}
