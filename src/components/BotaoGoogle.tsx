import { useMutation } from '@tanstack/react-query';

import { features } from '@/brand';
import { Button } from '@/components/ui/Button';
import { entrarComGoogle } from '@/features/auth/api';
import { t } from '@/strings/pt-BR';

/** "G" do Google em SVG (cores oficiais do logotipo, exigidas pelas regras de marca do Google). */
function LogoGoogle() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
      <path
        fill="#4285F4"
        d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.7Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24Z"
      />
      <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8l4-3.1Z" />
      <path
        fill="#EA4335"
        d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9Z"
      />
    </svg>
  );
}

/**
 * "Continuar com Google". Só aparece se a marca ligar `features.loginGoogle`
 * (e o Google estiver configurado no painel do Supabase).
 */
export function BotaoGoogle() {
  const mutacao = useMutation({ mutationFn: entrarComGoogle });

  if (!features.loginGoogle) return null;

  return (
    <div className="flex flex-col gap-2">
      <Button variante="secundario" onClick={() => mutacao.mutate()} carregando={mutacao.isPending}>
        <LogoGoogle />
        {t.auth.botaoGoogle}
      </Button>
      <p className="text-center text-xs text-muted">{t.auth.avisoGoogle}</p>
      {mutacao.isError ? (
        <p role="alert" className="text-center text-sm text-error">
          {t.auth.erroGoogle}
        </p>
      ) : null}
    </div>
  );
}
