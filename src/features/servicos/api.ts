import { supabase } from '@/lib/supabase';
import type { Tables } from '@/types/database';

export type Servico = Tables<'services'>;

/** Serviços ativos, na ordem definida pela barbearia. RLS já filtra `active`. */
export async function listarServicos(): Promise<Servico[]> {
  const { data, error } = await supabase
    .from('services')
    .select('*')
    .eq('active', true)
    .order('sort_order', { ascending: true })
    .order('name', { ascending: true });
  if (error) throw error;
  return data;
}
