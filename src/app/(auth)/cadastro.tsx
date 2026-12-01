import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Linking, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { brand } from '@/brand';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { Input } from '@/components/ui/Input';
import { cadastrar } from '@/features/auth/api';
import { mensagemDeErroAuth } from '@/features/auth/erros';
import { cadastroSchema, type CadastroForm } from '@/features/auth/validacao';
import { formatarTelefone } from '@/lib/formato';
import { t } from '@/strings/pt-BR';
import { useTheme } from '@/theme';

export default function Cadastro() {
  const { spacing } = useTheme();
  const [cadastroPendente, setCadastroPendente] = useState(false);
  const { control, handleSubmit } = useForm<CadastroForm>({
    resolver: zodResolver(cadastroSchema),
    defaultValues: {
      nomeCompleto: '',
      telefone: '',
      email: '',
      senha: '',
      confirmarSenha: '',
      aceitouTermos: false,
      aceitaMarketing: false,
    },
  });

  const mutacao = useMutation({
    mutationFn: cadastrar,
    onSuccess: ({ logadoDeImediato }) => {
      // Já logado: o ouvinte de sessão troca de tela sozinho.
      // Confirmação de e-mail pendente: avisa a pessoa, sem navegar.
      if (!logadoDeImediato) setCadastroPendente(true);
    },
  });

  if (cadastroPendente) {
    return (
      <SafeAreaView style={{ flex: 1, justifyContent: 'center', padding: spacing.lg, gap: spacing.md }}>
        <AppText variante="titulo" centralizado>
          {t.auth.cadastroConcluidoTitulo}
        </AppText>
        <AppText cor="textMuted" centralizado>
          {t.auth.cadastroConcluidoTexto}
        </AppText>
        <Button titulo={t.auth.botaoEntrar} onPress={() => router.replace('/(auth)/entrar')} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}
      >
        <AppText variante="titulo">{t.auth.tituloCadastro}</AppText>

        <Controller
          control={control}
          name="nomeCompleto"
          render={({ field, fieldState }) => (
            <Input
              rotulo={t.auth.rotuloNomeCompleto}
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              erro={fieldState.error?.message}
              autoComplete="name"
              textContentType="name"
            />
          )}
        />

        <Controller
          control={control}
          name="telefone"
          render={({ field, fieldState }) => (
            <Input
              rotulo={t.auth.rotuloTelefone}
              value={field.value}
              onChangeText={(texto) => field.onChange(formatarTelefone(texto))}
              onBlur={field.onBlur}
              erro={fieldState.error?.message}
              keyboardType="phone-pad"
              autoComplete="tel"
              textContentType="telephoneNumber"
              maxLength={15}
            />
          )}
        />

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
              autoComplete="password-new"
              textContentType="newPassword"
            />
          )}
        />

        <Controller
          control={control}
          name="confirmarSenha"
          render={({ field, fieldState }) => (
            <Input
              rotulo={t.auth.rotuloConfirmarSenha}
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              erro={fieldState.error?.message}
              senha
              autoComplete="password-new"
              textContentType="newPassword"
            />
          )}
        />

        <Controller
          control={control}
          name="aceitouTermos"
          render={({ field, fieldState }) => (
            <View style={{ gap: spacing.xs }}>
              <Checkbox marcado={field.value} aoAlternar={field.onChange} erro={fieldState.error?.message}>
                <AppText variante="legenda">{t.auth.aceiteTermosLabel}</AppText>
              </Checkbox>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, paddingLeft: 30 }}>
                <Pressable onPress={() => Linking.openURL(brand.links.termosUso)}>
                  <AppText variante="legenda" cor="primary">
                    {t.auth.verTermos}
                  </AppText>
                </Pressable>
                <Pressable onPress={() => Linking.openURL(brand.links.politicaPrivacidade)}>
                  <AppText variante="legenda" cor="primary">
                    {t.auth.verPrivacidade}
                  </AppText>
                </Pressable>
              </View>
            </View>
          )}
        />

        <Controller
          control={control}
          name="aceitaMarketing"
          render={({ field }) => (
            <Checkbox marcado={field.value} aoAlternar={field.onChange}>
              <AppText variante="legenda">{t.auth.aceiteMarketingLabel}</AppText>
            </Checkbox>
          )}
        />

        {mutacao.isError ? (
          <AppText cor="error">{mensagemDeErroAuth(mutacao.error)}</AppText>
        ) : null}

        <Button
          titulo={t.auth.botaoCriarConta}
          onPress={handleSubmit((dados) => mutacao.mutate(dados))}
          carregando={mutacao.isPending}
        />

        <Button
          titulo={t.auth.linkIrParaLogin}
          variante="fantasma"
          onPress={() => router.replace('/(auth)/entrar')}
        />
      </ScrollView>
    </SafeAreaView>
  );
}
