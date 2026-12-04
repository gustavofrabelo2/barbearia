import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router';

import { features } from '@/brand';
import { Button } from '@/components/ui/Button';
import { entrarComoAdminDemo } from '@/features/auth/api';
import { t } from '@/strings/pt-BR';

/**
 * "Testar como administrador": abre o painel do admin para quem visita o
 * portfólio (recrutadores), sem cadastro. Só aparece se a marca ligar
 * `features.adminDemo`; quem protege de verdade é o banco (demo_mode).
 */
export function BotaoAdminDemo() {
  const navegar = useNavigate();
  const queryClient = useQueryClient();
  const mutacao = useMutation({
    mutationFn: entrarComoAdminDemo,
    onSuccess: async () => {
      // O papel pode ter sido lido antes de virar admin demo: busca de novo.
      await queryClient.invalidateQueries({ queryKey: ['papel'] });
      void navegar('/admin');
    },
  });

  if (!features.adminDemo) return null;

  return (
    <div className="flex flex-col gap-2">
      <Button variante="secundario" onClick={() => mutacao.mutate()} carregando={mutacao.isPending}>
        <ShieldCheck className="size-5" aria-hidden />
        {t.auth.botaoTestarAdmin}
      </Button>
      <p className="text-center text-xs text-muted">{t.auth.avisoAdminDemo}</p>
      {mutacao.isError ? (
        <p role="alert" className="text-center text-sm text-error">
          {t.auth.erroAdminDemo}
        </p>
      ) : null}
    </div>
  );
}
