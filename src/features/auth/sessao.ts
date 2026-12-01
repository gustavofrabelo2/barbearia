import type { Session } from '@supabase/supabase-js';
import { create } from 'zustand';

import { supabase } from '@/lib/supabase';

interface EstadoSessao {
  sessao: Session | null;
  carregando: boolean;
}

const useSessaoStore = create<EstadoSessao>(() => ({
  sessao: null,
  carregando: true,
}));

let ouvinteLigado = false;

/**
 * Liga o ouvinte de sessão do Supabase. Chamar uma única vez, no layout
 * raiz do app. Chamadas repetidas não fazem nada (é seguro chamar de novo).
 */
export function iniciarOuvinteDeSessao(): void {
  if (ouvinteLigado) return;
  ouvinteLigado = true;

  supabase.auth
    .getSession()
    .then(({ data }) => useSessaoStore.setState({ sessao: data.session, carregando: false }))
    .catch(() => useSessaoStore.setState({ carregando: false }));

  supabase.auth.onAuthStateChange((_evento, sessao) => {
    useSessaoStore.setState({ sessao, carregando: false });
  });
}

/** Sessão atual (null = ninguém logado). */
export function useSessao(): Session | null {
  return useSessaoStore((estado) => estado.sessao);
}

/** true enquanto o app ainda não sabe se há sessão salva no aparelho. */
export function useSessaoCarregando(): boolean {
  return useSessaoStore((estado) => estado.carregando);
}
