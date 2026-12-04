import { LoaderCircle, ShieldAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router';

import { EmptyState } from '@/components/ui/EmptyState';
import { classesDoBotao } from '@/components/ui/estilos';
import { useMeuPapel } from '@/features/admin/papel';
import { useSessao, useSessaoCarregando } from '@/features/auth/sessao';
import { t } from '@/strings/pt-BR';

/** Para onde a pessoa queria ir antes de ser mandada para o login. */
interface EstadoDeRetorno {
  de?: string;
}

function CarregandoPagina() {
  return (
    <div role="status" aria-label={t.comum.carregando} className="flex min-h-dvh items-center justify-center">
      <LoaderCircle className="size-8 animate-spin text-primary" aria-hidden />
    </div>
  );
}

/**
 * Só deixa passar quem está logado. Quem não está vai para /entrar e, depois
 * do login, volta para onde queria ir.
 * Lembrete: isto é conforto, não segurança — quem protege os dados é o RLS.
 */
export function SoLogado({ children }: { children: ReactNode }) {
  const sessao = useSessao();
  const carregando = useSessaoCarregando();
  const local = useLocation();
  if (carregando) return <CarregandoPagina />;
  if (!sessao) {
    const de = `${local.pathname}${local.search}`;
    return <Navigate to="/entrar" replace state={{ de } satisfies EstadoDeRetorno} />;
  }
  return children;
}

/**
 * Só deixa passar admin (usar dentro de <SoLogado>). Quem não é admin vê um
 * aviso. Conforto, não segurança: o banco recusa qualquer escrita de não-admin.
 */
export function SoAdmin({ children }: { children: ReactNode }) {
  const papel = useMeuPapel();
  if (papel.isPending) return <CarregandoPagina />;
  if (papel.data !== 'admin' && papel.data !== 'admin_demo') {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <EmptyState icone={ShieldAlert} titulo={t.admin.semPermissaoTitulo} texto={t.admin.semPermissaoTexto}>
          <Link to="/app" className={classesDoBotao('secundario', false)}>
            {t.admin.voltarAoSite}
          </Link>
        </EmptyState>
      </div>
    );
  }
  return children;
}

/** Páginas de entrada (login/cadastro): quem já está logado segue direto. */
export function SoVisitante({ children }: { children: ReactNode }) {
  const sessao = useSessao();
  const carregando = useSessaoCarregando();
  const estado = useLocation().state as EstadoDeRetorno | null;
  if (carregando) return <CarregandoPagina />;
  if (sessao) {
    // Só aceita destinos internos do site (nunca um endereço externo).
    const destino = estado?.de?.startsWith('/') && !estado.de.startsWith('//') ? estado.de : '/app';
    return <Navigate to={destino} replace />;
  }
  return children;
}
