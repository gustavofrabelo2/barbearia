import type { Enums } from '@/types/database';

/**
 * Combina os agendamentos do cliente com seus serviços e o nome do barbeiro,
 * e separa "próximos" de "histórico". Função pura (sem rede) para poder ser
 * testada: quem busca os dados é `src/features/agendamentos/api.ts`.
 */

export interface LinhaAgendamento {
  id: string;
  starts_at: string;
  ends_at: string;
  status: Enums<'appointment_status'>;
  total_price_cents: number;
  total_duration_min: number;
  barber_id: string;
}

export interface LinhaServicoDoAgendamento {
  appointment_id: string;
  service_id: string;
  service_name: string;
  price_cents: number;
  covered_by_plan: boolean;
}

export interface LinhaBarbeiro {
  id: string;
  display_name: string;
}

export interface ServicoDoAgendamento {
  id: string;
  nome: string;
  precoCents: number;
  cobertoPeloPlano: boolean;
}

export interface AgendamentoCompleto {
  id: string;
  startsAt: string;
  endsAt: string;
  status: Enums<'appointment_status'>;
  totalPriceCents: number;
  totalDurationMin: number;
  barberId: string;
  barberNome: string;
  servicos: ServicoDoAgendamento[];
}

export function montarAgendamentos(
  agendamentos: readonly LinhaAgendamento[],
  servicos: readonly LinhaServicoDoAgendamento[],
  barbeiros: readonly LinhaBarbeiro[],
): AgendamentoCompleto[] {
  const nomePorBarbeiro = new Map(barbeiros.map((b) => [b.id, b.display_name]));
  const servicosPorAgendamento = new Map<string, LinhaServicoDoAgendamento[]>();
  for (const servico of servicos) {
    const lista = servicosPorAgendamento.get(servico.appointment_id) ?? [];
    lista.push(servico);
    servicosPorAgendamento.set(servico.appointment_id, lista);
  }

  return agendamentos.map((a) => ({
    id: a.id,
    startsAt: a.starts_at,
    endsAt: a.ends_at,
    status: a.status,
    totalPriceCents: a.total_price_cents,
    totalDurationMin: a.total_duration_min,
    barberId: a.barber_id,
    barberNome: nomePorBarbeiro.get(a.barber_id) ?? '',
    servicos: (servicosPorAgendamento.get(a.id) ?? []).map((s) => ({
      id: s.service_id,
      nome: s.service_name,
      precoCents: s.price_cents,
      cobertoPeloPlano: s.covered_by_plan,
    })),
  }));
}

export interface AgendamentosSeparados {
  proximos: AgendamentoCompleto[];
  historico: AgendamentoCompleto[];
}

/** "Próximos": só os agendados e ainda no futuro. O resto (cancelado, concluído, falta ou passado) vai pro histórico. */
export function separarProximosEHistorico(
  agendamentos: readonly AgendamentoCompleto[],
  agora: Date = new Date(),
): AgendamentosSeparados {
  const proximos: AgendamentoCompleto[] = [];
  const historico: AgendamentoCompleto[] = [];
  for (const a of agendamentos) {
    const futuro = a.status === 'agendado' && new Date(a.startsAt).getTime() >= agora.getTime();
    (futuro ? proximos : historico).push(a);
  }
  return { proximos, historico };
}
