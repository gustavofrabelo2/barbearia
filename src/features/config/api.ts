import { supabase } from '@/lib/supabase';
import type { Tables } from '@/types/database';

export type Configuracoes = Tables<'shop_settings'>;

/** Configurações da barbearia (linha única). Usado para regras exibidas na tela (ex.: antecedência de cancelamento). */
export async function buscarConfiguracoes(): Promise<Configuracoes> {
  const { data, error } = await supabase.from('shop_settings').select('*').single();
  if (error) throw error;
  return data;
}
