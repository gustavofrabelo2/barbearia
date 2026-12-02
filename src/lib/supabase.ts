import { createClient } from '@supabase/supabase-js';

import { brand } from '@/brand';
import type { Database } from '@/types/database';

/**
 * Cliente único do Supabase para todo o site.
 *
 * Só a chave "anon" entra aqui (é pública por natureza; quem protege os dados
 * é o RLS no banco). A service_role NUNCA vai para o site — fica só nas
 * Edge Functions.
 *
 * A sessão fica guardada no navegador (localStorage). `detectSessionInUrl`
 * permite que os links de e-mail (confirmar conta, redefinir senha) façam
 * login ao abrir o site.
 */
export const supabase = createClient<Database>(brand.supabase.url, brand.supabase.anonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
  },
});
