import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { Link, useLocation } from 'react-router';

import { BotaoAdminDemo } from '@/components/BotaoAdminDemo';
import { BotaoGoogle } from '@/components/BotaoGoogle';
import { BotaoVisitante } from '@/components/BotaoVisitante';
import { Button } from '@/components/ui/Button';
import { classesDoBotao } from '@/components/ui/estilos';
import { Input } from '@/components/ui/Input';
import { entrar } from '@/features/auth/api';
import { mensagemDeErroAuth } from '@/features/auth/erros';
import { loginSchema, type LoginForm } from '@/features/auth/validacao';
import { t } from '@/strings/pt-BR';

export default function Entrar() {
  const local = useLocation();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', senha: '' },
  });

  const mutacao = useMutation({
    mutationFn: (dados: LoginForm) => entrar(dados.email, dados.senha),
    // Sucesso: o ouvinte de sessão percebe o login e a rota (SoVisitante em
    // src/rotas.tsx) leva a pessoa para onde ela queria ir. Nada a fazer aqui.
  });

  return (
    <div className="mx-auto flex max-w-md flex-col gap-6 px-4 py-12">
      <div className="flex flex-col gap-2">
        <h1 className="titulo text-5xl">{t.auth.tituloEntrar}</h1>
        <p className="text-muted">{t.auth.subtituloEntrar}</p>
      </div>

      <form
        noValidate
        onSubmit={handleSubmit((dados) => mutacao.mutate(dados))}
        className="flex flex-col gap-4"
      >
        <Input
          rotulo={t.auth.rotuloEmail}
          type="email"
          autoComplete="email"
          inputMode="email"
          erro={errors.email?.message}
          {...register('email')}
        />
        <Input
          rotulo={t.auth.rotuloSenha}
          senha
          autoComplete="current-password"
          erro={errors.senha?.message}
          {...register('senha')}
        />

        {mutacao.isError ? (
          <p role="alert" className="text-sm text-error">
            {mensagemDeErroAuth(mutacao.error)}
          </p>
        ) : null}

        <Button type="submit" carregando={mutacao.isPending}>
          {t.auth.botaoEntrar}
        </Button>
      </form>

      <BotaoGoogle />
      <BotaoVisitante />
      <BotaoAdminDemo />

      {/* Repassa o "para onde voltar" caso a pessoa resolva criar conta. */}
      <Link to="/cadastro" state={local.state} className={classesDoBotao('fantasma')}>
        {t.auth.linkIrParaCadastro}
      </Link>
    </div>
  );
}
