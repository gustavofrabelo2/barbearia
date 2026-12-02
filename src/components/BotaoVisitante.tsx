import { useMutation } from '@tanstack/react-query';
import { UserRound } from 'lucide-react';

import { features } from '@/brand';
import { Button } from '@/components/ui/Button';
import { entrarComoVisitante } from '@/features/auth/api';
import { t } from '@/strings/pt-BR';

/**
 * "Testar como visitante": entra com uma conta temporária (demo do portfólio).
 * Só aparece se a marca ligar `features.modoVisitante`.
 * Na página de entrar, a rota leva a pessoa para a área do cliente sozinha;
 * na página pública, `aoEntrar` decide para onde ir.
 */
export function BotaoVisitante({ aoEntrar }: { aoEntrar?: () => void }) {
  const mutacao = useMutation({ mutationFn: entrarComoVisitante, onSuccess: aoEntrar });

  if (!features.modoVisitante) return null;

  return (
    <div className="flex flex-col gap-2">
      <Button variante="secundario" onClick={() => mutacao.mutate()} carregando={mutacao.isPending}>
        <UserRound className="size-5" aria-hidden />
        {t.auth.botaoTestarVisitante}
      </Button>
      <p className="text-center text-xs text-muted">{t.auth.avisoVisitante}</p>
      {mutacao.isError ? (
        <p role="alert" className="text-center text-sm text-error">
          {t.auth.erroVisitante}
        </p>
      ) : null}
    </div>
  );
}
