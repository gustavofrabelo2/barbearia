import { useQuery } from '@tanstack/react-query';

import { buscarMeuPapel } from '@/features/admin/api';
import { useSessao } from '@/features/auth/sessao';

/**
 * Papel de quem está logado (cliente, barbeiro ou admin).
 * Serve só para mostrar ou esconder telas: quem protege os dados é o RLS.
 */
export function useMeuPapel() {
  const userId = useSessao()?.user.id;
  return useQuery({
    queryKey: ['papel', userId],
    queryFn: () => buscarMeuPapel(userId ?? ''),
    enabled: !!userId,
    staleTime: 5 * 60_000,
  });
}
