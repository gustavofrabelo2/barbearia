import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState } from 'react-native';

import { brand } from '@/brand';
import type { Database } from '@/types/database';

/**
 * Cliente único do Supabase para todo o app.
 *
 * Só a chave "anon" entra aqui (é pública por natureza; quem protege os dados
 * é o RLS no banco). A service_role NUNCA vai para o app — fica só nas
 * Edge Functions.
 */
export const supabase = createClient<Database>(brand.supabase.url, brand.supabase.anonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// Recomendação do Supabase para apps nativos: renova o token de sessão quando
// o app volta ao primeiro plano e para de tentar quando ele vai para o fundo.
AppState.addEventListener('change', (estado) => {
  if (estado === 'active') {
    void supabase.auth.startAutoRefresh();
  } else {
    void supabase.auth.stopAutoRefresh();
  }
});
