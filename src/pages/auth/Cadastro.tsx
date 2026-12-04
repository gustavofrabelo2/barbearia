import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { MailCheck } from 'lucide-react';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Link, useLocation } from 'react-router';

import { brand } from '@/brand';
import { BotaoGoogle } from '@/components/BotaoGoogle';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { EmptyState } from '@/components/ui/EmptyState';
import { classesDoBotao } from '@/components/ui/estilos';
import { Input } from '@/components/ui/Input';
import { cadastrar } from '@/features/auth/api';
import { mensagemDeErroAuth } from '@/features/auth/erros';
import { cadastroSchema, type CadastroForm } from '@/features/auth/validacao';
import { formatarTelefone } from '@/lib/formato';
import { t } from '@/strings/pt-BR';

export default function Cadastro() {
  const local = useLocation();
  const [cadastroPendente, setCadastroPendente] = useState(false);
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<CadastroForm>({
    resolver: zodResolver(cadastroSchema),
    defaultValues: {
      nomeCompleto: '',
      telefone: '',
      email: '',
      senha: '',
      confirmarSenha: '',
      // LGPD: os dois começam desmarcados; marketing é opcional.
      aceitouTermos: false,
      aceitaMarketing: false,
    },
  });

  const mutacao = useMutation({
    mutationFn: cadastrar,
    onSuccess: ({ logadoDeImediato }) => {
      // Já logado: a rota leva para a área do cliente sozinha.
      // Confirmação de e-mail pendente: avisa a pessoa, sem navegar.
      if (!logadoDeImediato) setCadastroPendente(true);
    },
  });

  if (cadastroPendente) {
    return (
      <div className="mx-auto max-w-md px-4 py-12">
        <EmptyState
          icone={MailCheck}
          titulo={t.auth.cadastroConcluidoTitulo}
          texto={t.auth.cadastroConcluidoTexto}
        >
          <Link to="/entrar" replace className={classesDoBotao('primario', false)}>
            {t.auth.botaoEntrar}
          </Link>
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-md flex-col gap-6 px-4 py-12">
      <div className="flex flex-col gap-2">
        <h1 className="titulo text-5xl">{t.auth.tituloCadastro}</h1>
        <p className="text-muted">{t.auth.subtituloCadastro}</p>
      </div>

      <form
        noValidate
        onSubmit={handleSubmit((dados) => mutacao.mutate(dados))}
        className="flex flex-col gap-4"
      >
        <Input
          rotulo={t.auth.rotuloNomeCompleto}
          autoComplete="name"
          erro={errors.nomeCompleto?.message}
          {...register('nomeCompleto')}
        />

        <Controller
          control={control}
          name="telefone"
          render={({ field, fieldState }) => (
            <Input
              rotulo={t.auth.rotuloTelefone}
              type="tel"
              inputMode="tel"
              autoComplete="tel-national"
              maxLength={15}
              name={field.name}
              ref={field.ref}
              value={field.value}
              onChange={(evento) => field.onChange(formatarTelefone(evento.target.value))}
              onBlur={field.onBlur}
              erro={fieldState.error?.message}
            />
          )}
        />

        <Input
          rotulo={t.auth.rotuloEmail}
          type="email"
          inputMode="email"
          autoComplete="email"
          erro={errors.email?.message}
          {...register('email')}
        />
        <Input
          rotulo={t.auth.rotuloSenha}
          senha
          autoComplete="new-password"
          erro={errors.senha?.message}
          {...register('senha')}
        />
        <Input
          rotulo={t.auth.rotuloConfirmarSenha}
          senha
          autoComplete="new-password"
          erro={errors.confirmarSenha?.message}
          {...register('confirmarSenha')}
        />

        <div className="flex flex-col gap-2">
          <Checkbox erro={errors.aceitouTermos?.message} {...register('aceitouTermos')}>
            {t.auth.aceiteTermosLabel}
          </Checkbox>
          <div className="flex flex-wrap gap-x-4 gap-y-1 pl-8 text-sm">
            <a
              href={brand.links.termosUso}
              target="_blank"
              rel="noreferrer"
              className="text-primary underline"
            >
              {t.auth.verTermos}
            </a>
            <a
              href={brand.links.politicaPrivacidade}
              target="_blank"
              rel="noreferrer"
              className="text-primary underline"
            >
              {t.auth.verPrivacidade}
            </a>
          </div>
        </div>

        <Checkbox {...register('aceitaMarketing')}>{t.auth.aceiteMarketingLabel}</Checkbox>

        {mutacao.isError ? (
          <p role="alert" className="text-sm text-error">
            {mensagemDeErroAuth(mutacao.error)}
          </p>
        ) : null}

        <Button type="submit" carregando={mutacao.isPending}>
          {t.auth.botaoCriarConta}
        </Button>
      </form>

      <BotaoGoogle />

      <Link to="/entrar" state={local.state} className={classesDoBotao('fantasma')}>
        {t.auth.linkIrParaLogin}
      </Link>
    </div>
  );
}
