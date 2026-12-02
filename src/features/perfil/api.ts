import { supabase } from '@/lib/supabase';
import type { Tables } from '@/types/database';

export type Perfil = Tables<'profiles'>;

/** Perfil do usuário logado (RLS: cada um só lê/altera o próprio, exceto admin). */
export async function buscarMeuPerfil(userId: string): Promise<Perfil> {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).single();
  if (error) throw error;
  return data;
}
