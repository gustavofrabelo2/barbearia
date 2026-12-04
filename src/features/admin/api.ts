import { brand } from '@/brand';
import { inicioDoDiaNoFuso, semanaParaEnvio, type SemanaDeTrabalho } from '@/lib/admin';
import { somarDias } from '@/lib/formato';
import { supabase } from '@/lib/supabase';
import type { Enums, Tables, TablesUpdate } from '@/types/database';

/**
 * Chamadas da área do admin. Quem protege de verdade é o banco: as políticas
 * de RLS e as funções `admin_*` conferem `is_admin()` em toda escrita.
 */

export type Papel = Enums<'app_role'>;
export type Servico = Tables<'services'>;
export type Configuracoes = Tables<'shop_settings'>;
export type Bloqueio = Tables<'time_off'>;

// ---------- Papel do usuário logado ----------

/** Papel como o site enxerga: inclui o admin de demonstração (demo do portfólio). */
export type PapelNaTela = Papel | 'admin_demo';

export async function buscarMeuPapel(userId: string): Promise<PapelNaTela> {
  const [papel, demo] = await Promise.all([
    supabase.from('user_roles').select('role').eq('user_id', userId).maybeSingle(),
    supabase.from('demo_admins').select('user_id').eq('user_id', userId).maybeSingle(),
  ]);
  if (papel.error) throw papel.error;
  if (demo.error) throw demo.error;
  if (papel.data?.role === 'admin') return 'admin';
  if (demo.data) return 'admin_demo';
  return papel.data?.role ?? 'cliente';
}

// ---------- Painel ----------

export interface Indicadores {
  agendamentos_hoje: number;
  faturamento_mes_cents: number;
  assinantes_ativos: number;
  assinantes_inadimplentes: number;
  taxa_faltas: number | null;
}

export async function buscarIndicadores(): Promise<Indicadores> {
  const { data, error } = await supabase.rpc('admin_dashboard');
  if (error) throw error;
  return data as unknown as Indicadores;
}

// ---------- Relatórios ----------

export interface Relatorio {
  concluidos: number;
  faltas: number;
  cancelados: number;
  agendados: number;
  faturamento_cents: number;
  previsto_cents: number;
  ticket_medio_cents: number | null;
  /** % de quem veio entre concluídos e faltas; null sem dados. */
  comparecimento: number | null;
  por_barbeiro: { nome: string; concluidos: number; faltas: number; cancelados: number; faturamento_cents: number }[];
  por_servico: { nome: string; quantidade: number; faturamento_cents: number }[];
  por_dia: { dia: string; concluidos: number; faturamento_cents: number }[];
}

/** Números do período (datas AAAA-MM-DD no fuso da barbearia). O banco aplica a privacidade do admin demo. */
export async function buscarRelatorio(de: string, ate: string): Promise<Relatorio> {
  const { data, error } = await supabase.rpc('admin_relatorio', { p_de: de, p_ate: ate });
  if (error) throw error;
  return data as unknown as Relatorio;
}

export interface AgendamentoDaAgenda {
  id: string;
  startsAt: string;
  endsAt: string;
  status: Enums<'appointment_status'>;
  totalPriceCents: number;
  barberNome: string;
  clienteNome: string;
  clienteTelefone: string | null;
  servicos: string[];
  observacao: string;
}

/** Todos os agendamentos de um dia ("AAAA-MM-DD", no fuso da barbearia). */
export async function listarAgendaDoDia(dia: string): Promise<AgendamentoDaAgenda[]> {
  const inicio = inicioDoDiaNoFuso(dia, brand.timezone);
  const fim = inicioDoDiaNoFuso(somarDias(dia, 1), brand.timezone);

  const { data: agendamentos, error } = await supabase
    .from('appointments')
    .select('id, starts_at, ends_at, status, total_price_cents, barber_id, client_id, guest_name, notes')
    .gte('starts_at', inicio)
    .lt('starts_at', fim)
    .order('starts_at', { ascending: true });
  if (error) throw error;
  if (agendamentos.length === 0) return [];

  const idsClientes = [...new Set(agendamentos.map((a) => a.client_id).filter((id): id is string => !!id))];
  const [servicos, barbeiros, clientes] = await Promise.all([
    supabase
      .from('appointment_services')
      .select('appointment_id, service_name')
      .in(
        'appointment_id',
        agendamentos.map((a) => a.id),
      ),
    supabase.from('barbers').select('id, display_name'),
    idsClientes.length
      ? supabase.from('profiles').select('id, full_name, phone').in('id', idsClientes)
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (servicos.error) throw servicos.error;
  if (barbeiros.error) throw barbeiros.error;
  if (clientes.error) throw clientes.error;

  const nomeBarbeiro = new Map(barbeiros.data.map((b) => [b.id, b.display_name]));
  const cliente = new Map((clientes.data ?? []).map((c) => [c.id, c]));

  return agendamentos.map((a) => {
    const pessoa = a.client_id ? cliente.get(a.client_id) : undefined;
    return {
      id: a.id,
      startsAt: a.starts_at,
      endsAt: a.ends_at,
      status: a.status,
      totalPriceCents: a.total_price_cents,
      barberNome: nomeBarbeiro.get(a.barber_id) ?? '',
      clienteNome: pessoa?.full_name || a.guest_name || '',
      clienteTelefone: pessoa?.phone ?? null,
      servicos: servicos.data.filter((s) => s.appointment_id === a.id).map((s) => s.service_name),
      observacao: a.notes,
    };
  });
}

/**
 * Encaixe: o admin marca para quem não tem conta (cliente de balcão, telefone).
 * Pode ser fora da grade de horários, mas nunca por cima de outro agendamento
 * (o banco recusa com HORARIO_INDISPONIVEL).
 */
export async function criarEncaixe(dados: {
  nome: string;
  barbeiroId: string;
  servicos: string[];
  inicio: string;
  observacao: string;
}): Promise<void> {
  const { error } = await supabase.rpc('create_appointment', {
    p_service_ids: dados.servicos,
    p_starts_at: dados.inicio,
    p_barber_id: dados.barbeiroId,
    p_guest_name: dados.nome,
    p_notes: dados.observacao,
  });
  if (error) throw error;
}

export async function marcarStatus(id: string, status: 'concluido' | 'falta'): Promise<void> {
  const { error } = await supabase.rpc('set_appointment_status', { p_id: id, p_status: status });
  if (error) throw error;
}

export async function cancelarPelaBarbearia(id: string): Promise<void> {
  const { error } = await supabase.rpc('cancel_appointment', { p_id: id });
  if (error) throw error;
}

// ---------- Serviços ----------

/** Todos os serviços, inclusive os desativados (o RLS libera para o admin). */
export async function listarTodosServicos(): Promise<Servico[]> {
  const { data, error } = await supabase
    .from('services')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('name', { ascending: true });
  if (error) throw error;
  return data;
}

export interface DadosServico {
  name: string;
  description: string;
  category: string;
  duration_min: number;
  price_cents: number;
  active: boolean;
  sort_order: number;
}

export async function salvarServico(id: string | null, dados: DadosServico): Promise<void> {
  const { error } = id
    ? await supabase.from('services').update(dados).eq('id', id)
    : await supabase.from('services').insert(dados);
  if (error) throw error;
}

// ---------- Barbeiros ----------

export interface BarbeiroCompleto {
  id: string;
  nome: string;
  bio: string;
  ativo: boolean;
  userId: string | null;
  /** Caminho da foto na pasta "fotos" (ou null). */
  foto: string | null;
  servicos: string[];
  expediente: { weekday: number; start_time: string; end_time: string }[];
}

export async function listarBarbeiros(): Promise<BarbeiroCompleto[]> {
  const [barbeiros, servicos, expediente] = await Promise.all([
    supabase.from('barbers').select('id, display_name, bio, active, user_id, sort_order, avatar_url').order('sort_order'),
    supabase.from('barber_services').select('barber_id, service_id'),
    supabase.from('working_hours').select('barber_id, weekday, start_time, end_time'),
  ]);
  if (barbeiros.error) throw barbeiros.error;
  if (servicos.error) throw servicos.error;
  if (expediente.error) throw expediente.error;

  return barbeiros.data.map((b) => ({
    id: b.id,
    nome: b.display_name,
    bio: b.bio,
    ativo: b.active,
    userId: b.user_id,
    foto: b.avatar_url,
    servicos: servicos.data.filter((s) => s.barber_id === b.id).map((s) => s.service_id),
    expediente: expediente.data.filter((e) => e.barber_id === b.id),
  }));
}

export interface DadosBarbeiro {
  nome: string;
  bio: string;
  ativo: boolean;
  servicos: string[];
  semana: SemanaDeTrabalho;
}

/** Salva tudo de uma vez (transação no banco: ou grava tudo, ou nada). */
export async function salvarBarbeiro(id: string | null, dados: DadosBarbeiro): Promise<void> {
  const { error } = await supabase.rpc('admin_salvar_barbeiro', {
    p_id: id,
    p_nome: dados.nome,
    p_bio: dados.bio,
    p_ativo: dados.ativo,
    p_servicos: dados.servicos,
    p_expediente: semanaParaEnvio(dados.semana),
  });
  if (error) throw error;
}

// ---------- Fotos ----------

/** Grava (ou tira, com null) a foto de um serviço ou barbeiro. */
export async function gravarFoto(tipo: 'servicos' | 'barbeiros', id: string, caminho: string | null): Promise<void> {
  const { error } =
    tipo === 'servicos'
      ? await supabase.from('services').update({ photo_url: caminho }).eq('id', id)
      : await supabase.from('barbers').update({ avatar_url: caminho }).eq('id', id);
  if (error) throw error;
}

// ---------- Equipe (contas e papéis) ----------

export interface Pessoa {
  id: string;
  nome: string;
  email: string | null;
  telefone: string | null;
  papel: Papel;
}

export async function listarPessoas(): Promise<Pessoa[]> {
  const [perfis, papeis] = await Promise.all([
    supabase.from('profiles').select('id, full_name, email, phone').order('full_name'),
    supabase.from('user_roles').select('user_id, role'),
  ]);
  if (perfis.error) throw perfis.error;
  if (papeis.error) throw papeis.error;
  const papelPorPessoa = new Map(papeis.data.map((p) => [p.user_id, p.role]));
  return perfis.data.map((p) => ({
    id: p.id,
    nome: p.full_name,
    email: p.email,
    telefone: p.phone,
    papel: papelPorPessoa.get(p.id) ?? 'cliente',
  }));
}

export async function alterarPapel(userId: string, papel: Papel): Promise<void> {
  const { error } = await supabase.rpc('admin_set_role', { p_user_id: userId, p_role: papel });
  if (error) throw error;
}

/** Liga (ou desliga, com null) a conta de uma pessoa ao cadastro de um barbeiro. */
export async function vincularBarbeiro(barbeiroId: string, userId: string | null): Promise<void> {
  const { error } = await supabase.rpc('admin_link_barber', { p_barber_id: barbeiroId, p_user_id: userId });
  if (error) throw error;
}

// ---------- Ajustes ----------

export type DadosConfiguracoes = Pick<
  TablesUpdate<'shop_settings'>,
  | 'shop_name'
  | 'slot_interval_min'
  | 'min_booking_notice_min'
  | 'min_cancel_notice_min'
  | 'max_booking_days_ahead'
  | 'no_show_policy'
>;

export async function salvarConfiguracoes(dados: DadosConfiguracoes): Promise<void> {
  // Linha única (id = true).
  const { error } = await supabase.from('shop_settings').update(dados).eq('id', true);
  if (error) throw error;
}

// ---------- Folgas e feriados ----------

/** Bloqueios de hoje em diante. barber_id vazio = barbearia toda. */
export async function listarBloqueios(): Promise<Bloqueio[]> {
  const { data, error } = await supabase
    .from('time_off')
    .select('*')
    .gte('ends_at', new Date().toISOString())
    .order('starts_at', { ascending: true });
  if (error) throw error;
  return data;
}

export async function criarBloqueio(dados: {
  barberId: string | null;
  inicio: string;
  fim: string;
  motivo: string;
}): Promise<void> {
  const { error } = await supabase.from('time_off').insert({
    barber_id: dados.barberId,
    starts_at: dados.inicio,
    ends_at: dados.fim,
    reason: dados.motivo,
  });
  if (error) throw error;
}

export async function apagarBloqueio(id: string): Promise<void> {
  const { error } = await supabase.from('time_off').delete().eq('id', id);
  if (error) throw error;
}
