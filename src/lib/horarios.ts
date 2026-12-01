/**
 * Organização dos horários devolvidos pelo servidor para exibir na grade.
 *
 * IMPORTANTE: quem decide quais horários existem é o banco (função
 * get_available_slots). Aqui só juntamos e agrupamos o que já veio pronto.
 * Funções puras (sem React, sem rede) para poderem ser testadas.
 */

/** Um horário livre de um barbeiro, como vem do servidor. */
export interface Slot {
  barber_id: string;
  starts_at: string;
  ends_at: string;
}

/** Um horário na grade, com todos os barbeiros que estão livres nele. */
export interface HorarioDaGrade {
  starts_at: string;
  ends_at: string;
  barberIds: string[];
}

export type Periodo = 'manha' | 'tarde' | 'noite';

export interface GrupoDeHorarios {
  periodo: Periodo;
  horarios: HorarioDaGrade[];
}

/**
 * Junta os horários de vários barbeiros num só por horário de início.
 * Usado em "qualquer barbeiro": o cliente vê cada horário uma única vez.
 */
export function unirHorarios(slots: readonly Slot[]): HorarioDaGrade[] {
  const porInicio = new Map<number, HorarioDaGrade>();
  for (const slot of slots) {
    const inicio = new Date(slot.starts_at).getTime();
    if (Number.isNaN(inicio)) continue;
    const existente = porInicio.get(inicio);
    if (existente) {
      if (!existente.barberIds.includes(slot.barber_id)) existente.barberIds.push(slot.barber_id);
    } else {
      porInicio.set(inicio, {
        starts_at: slot.starts_at,
        ends_at: slot.ends_at,
        barberIds: [slot.barber_id],
      });
    }
  }
  return [...porInicio.entries()].sort(([a], [b]) => a - b).map(([, horario]) => horario);
}

/** Hora (0-23) de um instante no fuso informado. */
export function horaNoFuso(iso: string, fuso: string): number {
  const texto = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    hour12: false,
    timeZone: fuso,
  }).format(new Date(iso));
  return Number(texto) % 24;
}

export function periodoDoHorario(iso: string, fuso: string): Periodo {
  const hora = horaNoFuso(iso, fuso);
  if (hora < 12) return 'manha';
  if (hora < 18) return 'tarde';
  return 'noite';
}

/** Separa os horários em manhã, tarde e noite (só devolve períodos que têm horário). */
export function agruparPorPeriodo(
  horarios: readonly HorarioDaGrade[],
  fuso: string,
): GrupoDeHorarios[] {
  const ordem: Periodo[] = ['manha', 'tarde', 'noite'];
  const grupos = new Map<Periodo, HorarioDaGrade[]>();
  for (const horario of horarios) {
    const periodo = periodoDoHorario(horario.starts_at, fuso);
    const lista = grupos.get(periodo) ?? [];
    lista.push(horario);
    grupos.set(periodo, lista);
  }
  return ordem
    .filter((periodo) => grupos.has(periodo))
    .map((periodo) => ({ periodo, horarios: grupos.get(periodo) ?? [] }));
}

/**
 * Antecedência em minutos entre agora e o início do horário.
 * Usado só para avisar o cliente; quem barra de verdade é o servidor.
 */
export function minutosAte(iso: string, agora: Date = new Date()): number {
  return Math.floor((new Date(iso).getTime() - agora.getTime()) / 60000);
}

/** O cliente ainda pode cancelar/remarcar? (espelho da regra do servidor, para a tela) */
export function podeAlterar(iso: string, antecedenciaMinimaMin: number, agora: Date = new Date()): boolean {
  return minutosAte(iso, agora) >= antecedenciaMinimaMin;
}
