import { useMutation, useQuery } from '@tanstack/react-query';
import { LogOut, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router';

import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/EmptyState';
import { classesDoBotao } from '@/components/ui/estilos';
import { Skeleton } from '@/components/ui/Skeleton';
import { useMeuPapel } from '@/features/admin/papel';
import { sair } from '@/features/auth/api';
import { useSessao } from '@/features/auth/sessao';
import { buscarMeuPerfil } from '@/features/perfil/api';
import { formatarTelefone } from '@/lib/formato';
import { t } from '@/strings/pt-BR';

export default function Perfil() {
  const sessao = useSessao();
  const userId = sessao?.user.id;

  const consulta = useQuery({
    queryKey: ['perfil', userId],
    queryFn: () => buscarMeuPerfil(userId ?? ''),
    enabled: !!userId,
  });
  // Ao sair, a rota protegida manda para /entrar e o cache é limpo (src/main.tsx).
  const mutacaoSair = useMutation({ mutationFn: sair });
  const papel = useMeuPapel();

  return (
    <div className="flex flex-col gap-8">
      <h1 className="titulo text-4xl">{t.cliente.abaPerfil}</h1>

      {consulta.isPending ? (
        <div className="flex flex-col items-center gap-3">
          <Skeleton className="size-20 rounded-full" />
          <Skeleton className="h-5 w-40" />
        </div>
      ) : null}

      {consulta.isError ? (
        <ErrorState mensagem={t.cliente.perfilErro} aoTentarDeNovo={() => void consulta.refetch()} />
      ) : null}

      {consulta.data ? (
        <div className="flex flex-col items-center gap-2 text-center">
          <Avatar nome={consulta.data.full_name} url={consulta.data.avatar_url} tamanho={80} />
          <p className="mt-2 text-xl font-medium">{consulta.data.full_name}</p>
          <p className="text-muted">{consulta.data.email}</p>
          <p className="text-muted">
            {consulta.data.phone ? formatarTelefone(consulta.data.phone) : t.cliente.perfilSemTelefone}
          </p>
        </div>
      ) : null}

      {sessao?.user.is_anonymous ? (
        <div role="note" className="flex flex-col gap-1 rounded-lg border border-warning bg-surface p-4">
          <p className="font-medium">{t.cliente.perfilVisitanteTitulo}</p>
          <p className="text-sm text-muted">{t.cliente.perfilVisitanteTexto}</p>
        </div>
      ) : null}

      <div className="mx-auto flex w-full max-w-sm flex-col gap-3">
        {papel.data === 'admin' || papel.data === 'admin_demo' ? (
          <Link to="/admin" className={classesDoBotao('primario')}>
            <ShieldCheck className="size-5" aria-hidden />
            {t.cliente.botaoAreaAdmin}
          </Link>
        ) : null}
        <Button variante="secundario" onClick={() => mutacaoSair.mutate()} carregando={mutacaoSair.isPending}>
          <LogOut className="size-5" aria-hidden />
          {t.cliente.botaoSair}
        </Button>
      </div>
    </div>
  );
}
