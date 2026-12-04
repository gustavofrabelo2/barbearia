import { montarAgendamentos, type AgendamentoCompleto } from '@/lib/agendamentos';
import { barbeirosQueFazemTudo } from '@/lib/calendario';
import { supabase } from '@/lib/supabase';

export interface Horario {
  barber_id: string;
  starts_at: string;
  ends_at: string;
}

/** Barbeiro que aparece na escolha do agendamento. */
export interface BarbeiroParaEscolher {
  id: string;
  nome: string;
  bio: string;
  foto: string | null;
}

/** Barbeiros ativos que fazem TODOS os serviços escolhidos (o RLS só mostra os ativos ao cliente). */
export async function listarBarbeirosParaAgendar(
  serviceIds: string[],
): Promise<BarbeiroParaEscolher[]> {
  const [{ data: barbeiros, error: erroBarbeiros }, { data: fazem, error: erroFazem }] =
    await Promise.all([
      supabase
        .from('barbers')
        .select('id, display_name, bio, avatar_url')
        .eq('active', true)
        .order('sort_order', { ascending: true })
        .order('display_name', { ascending: true }),
      supabase.from('barber_services').select('barber_id, service_id').in('service_id', serviceIds),
    ]);
  if (erroBarbeiros) throw erroBarbeiros;
  if (erroFazem) throw erroFazem;
  return barbeirosQueFazemTudo(barbeiros, fazem, serviceIds).map((b) => ({
    id: b.id,
    nome: b.display_name,
    bio: b.bio,
    foto: b.avatar_url,
  }));
}

/** Dias (AAAA-MM-DD) do período que têm pelo menos um horário livre. Máximo de 62 dias por consulta. */
export async function buscarDiasLivres(
  serviceIds: string[],
  de: string,
  ate: string,
  barbeiroId: string | null,
): Promise<string[]> {
  const { data, error } = await supabase.rpc('get_available_days', {
    p_service_ids: serviceIds,
    p_from: de,
    p_to: ate,
    ...(barbeiroId ? { p_barber_id: barbeiroId } : {}),
  });
  if (error) throw error;
  return data;
}

/** Horários livres (regra fica no banco: expediente, bloqueios, antecedência, conflitos). */
export async function buscarHorarios(
  serviceIds: string[],
  data: string,
  barbeiroId: string | null,
): Promise<Horario[]> {
  const { data: horarios, error } = await supabase.rpc('get_available_slots', {
    p_service_ids: serviceIds,
    p_date: data,
    ...(barbeiroId ? { p_barber_id: barbeiroId } : {}),
  });
  if (error) throw error;
  return horarios;
}

/**
 * Cria o agendamento para o próprio cliente. Sem barbeiro escolhido,
 * o servidor pega um que esteja livre nesse horário.
 */
export async function criarAgendamento(
  serviceIds: string[],
  startsAt: string,
  barbeiroId: string | null,
): Promise<string> {
  const { data, error } = await supabase.rpc('create_appointment', {
    p_service_ids: serviceIds,
    p_starts_at: startsAt,
    ...(barbeiroId ? { p_barber_id: barbeiroId } : {}),
  });
  if (error) throw error;
  return data;
}

/** Remarca um agendamento do próprio cliente (o banco confere prazo e horário livre). */
export async function remarcarAgendamento(
  id: string,
  startsAt: string,
  barbeiroId: string | null,
): Promise<void> {
  const { error } = await supabase.rpc('reschedule_appointment', {
    p_id: id,
    p_new_starts_at: startsAt,
    ...(barbeiroId ? { p_barber_id: barbeiroId } : {}),
  });
  if (error) throw error;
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

  const [{ data: servicos, error: erroServicos }, { data: barbeiros, error: erroBarbeiros }] =
    await Promise.all([
      supabase
        .from('appointment_services')
        .select('appointment_id, service_id, service_name, price_cents, covered_by_plan')
        .in('appointment_id', idsAgendamentos),
      supabase.from('barbers').select('id, display_name').in('id', idsBarbeiros),
    ]);
  if (erroServicos) throw erroServicos;
  if (erroBarbeiros) throw erroBarbeiros;

  return montarAgendamentos(agendamentos, servicos, barbeiros);
}
