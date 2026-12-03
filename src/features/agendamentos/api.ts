import { montarAgendamentos, type AgendamentoCompleto } from '@/lib/agendamentos';
import { supabase } from '@/lib/supabase';

export interface Horario {
  barber_id: string;
  starts_at: string;
  ends_at: string;
}

/** Horários livres (regra fica no banco: expediente, bloqueios, antecedência, conflitos). */
export async function buscarHorarios(serviceIds: string[], data: string): Promise<Horario[]> {
  const { data: horarios, error } = await supabase.rpc('get_available_slots', {
    p_service_ids: serviceIds,
    p_date: data,
  });
  if (error) throw error;
  return horarios;
}

/** Cria o agendamento para o próprio cliente. O servidor escolhe o barbeiro disponível nesse horário. */
export async function criarAgendamento(serviceIds: string[], startsAt: string): Promise<string> {
  const { data, error } = await supabase.rpc('create_appointment', {
    p_service_ids: serviceIds,
    p_starts_at: startsAt,
  });
  if (error) throw error;
  return data;
}

export async function cancelarAgendamento(id: string): Promise<void> {
  const { error } = await supabase.rpc('cancel_appointment', { p_id: id });
  if (error) throw error;
}

/**
 * Agendamentos do próprio usuário logado. O filtro por client_id é necessário:
 * para o admin (e o barbeiro) o RLS libera mais linhas que as dele.
 */
export async function listarMeusAgendamentos(): Promise<AgendamentoCompleto[]> {
  const { data: usuario } = await supabase.auth.getSession();
  const meuId = usuario.session?.user.id;
  if (!meuId) return [];

  const { data: agendamentos, error: erroAgendamentos } = await supabase
    .from('appointments')
    .select('id, starts_at, ends_at, status, total_price_cents, total_duration_min, barber_id')
    .eq('client_id', meuId)
    .order('starts_at', { ascending: false });
  if (erroAgendamentos) throw erroAgendamentos;
  if (agendamentos.length === 0) return [];

  const idsAgendamentos = agendamentos.map((a) => a.id);
  const idsBarbeiros = [...new Set(agendamentos.map((a) => a.barber_id))];

  const [{ data: servicos, error: erroServicos }, { data: barbeiros, error: erroBarbeiros }] = await Promise.all([
    supabase
      .from('appointment_services')
      .select('appointment_id, service_name, price_cents, covered_by_plan')
      .in('appointment_id', idsAgendamentos),
    supabase.from('barbers').select('id, display_name').in('id', idsBarbeiros),
  ]);
  if (erroServicos) throw erroServicos;
  if (erroBarbeiros) throw erroBarbeiros;

  return montarAgendamentos(agendamentos, servicos, barbeiros);
}
