/**
 * Calendário do mês e agrupamentos usados na tela de agendar.
 * Funções puras (sem React, sem rede) para poderem ser testadas.
 * Datas sem hora no formato "AAAA-MM-DD"; meses no formato "AAAA-MM".
 */

const MESES = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];

function partes(mes: string): [number, number] {
  const [ano, m] = mes.split('-').map(Number);
  return [ano ?? 1970, m ?? 1];
}

function paraIso(ano: number, mes: number, dia: number): string {
  return new Date(Date.UTC(ano, mes - 1, dia)).toISOString().slice(0, 10);
}

/** "2026-12-18" -> "2026-12" */
export function mesDe(dataIso: string): string {
  return dataIso.slice(0, 7);
}

/** Soma (ou subtrai) meses: "2026-12" + 1 -> "2027-01" */
export function somarMeses(mes: string, quantidade: number): string {
  const [ano, m] = partes(mes);
  return paraIso(ano, m + quantidade, 1).slice(0, 7);
}

export function primeiroDiaDoMes(mes: string): string {
  return `${mes}-01`;
}

export function ultimoDiaDoMes(mes: string): string {
  const [ano, m] = partes(mes);
  return paraIso(ano, m + 1, 0);
}

/** "2026-12" -> "dezembro de 2026" */
export function nomeDoMes(mes: string): string {
  const [ano, m] = partes(mes);
  return `${MESES[m - 1] ?? ''} de ${ano}`;
}

export interface CelulaDoCalendario {
  iso: string;
  dia: number;
  /** false = dia do mês anterior/seguinte, só para completar a semana. */
  doMes: boolean;
}

/** Semanas do mês (domingo a sábado), completando com dias vizinhos. */
export function semanasDoMes(mes: string): CelulaDoCalendario[][] {
  const [ano, m] = partes(mes);
  const primeiro = new Date(Date.UTC(ano, m - 1, 1));
  const totalDias = new Date(Date.UTC(ano, m, 0)).getUTCDate();
  const vazioAntes = primeiro.getUTCDay();
  const totalCelulas = Math.ceil((vazioAntes + totalDias) / 7) * 7;

  const semanas: CelulaDoCalendario[][] = [];
  for (let i = 0; i < totalCelulas; i++) {
    const data = new Date(Date.UTC(ano, m - 1, 1 - vazioAntes + i));
    const celula = {
      iso: data.toISOString().slice(0, 10),
      dia: data.getUTCDate(),
      doMes: data.getUTCMonth() === m - 1,
    };
    if (i % 7 === 0) semanas.push([]);
    semanas[semanas.length - 1]?.push(celula);
  }
  return semanas;
}

/** Período [de, ate] cortado pelo intervalo permitido [minimo, maximo], ou null se não sobra nada. */
export function cortarPeriodo(
  de: string,
  ate: string,
  minimo: string,
  maximo: string,
): { de: string; ate: string } | null {
  const inicio = de > minimo ? de : minimo;
  const fim = ate < maximo ? ate : maximo;
  return inicio <= fim ? { de: inicio, ate: fim } : null;
}

export interface GrupoPorCategoria<T> {
  categoria: string;
  itens: T[];
}

/**
 * Agrupa pela categoria mantendo a ordem em que aparecem (a lista já vem na
 * ordem da barbearia). Itens sem categoria vão para o grupo `semCategoria`, no fim.
 */
export function agruparPorCategoria<T extends { category: string }>(
  itens: readonly T[],
  semCategoria: string,
): GrupoPorCategoria<T>[] {
  const grupos = new Map<string, T[]>();
  const vazios: T[] = [];
  for (const item of itens) {
    const categoria = item.category.trim();
    if (!categoria) {
      vazios.push(item);
      continue;
    }
    // Ignora maiúsculas/minúsculas: "barba" e "Barba" são o mesmo grupo.
    const chave =
      [...grupos.keys()].find((c) => c.toLowerCase() === categoria.toLowerCase()) ?? categoria;
    grupos.set(chave, [...(grupos.get(chave) ?? []), item]);
  }
  const resultado = [...grupos.entries()].map(([categoria, lista]) => ({
    categoria,
    itens: lista,
  }));
  if (vazios.length > 0) resultado.push({ categoria: semCategoria, itens: vazios });
  return resultado;
}

/** Barbeiros que fazem TODOS os serviços escolhidos. */
export function barbeirosQueFazemTudo<T extends { id: string }>(
  barbeiros: readonly T[],
  servicosDoBarbeiro: readonly { barber_id: string; service_id: string }[],
  servicoIds: readonly string[],
): T[] {
  return barbeiros.filter((b) =>
    servicoIds.every((sid) =>
      servicosDoBarbeiro.some((x) => x.barber_id === b.id && x.service_id === sid),
    ),
  );
}

export type PeriodoPronto = 'esteMes' | 'mesPassado' | '7dias' | '30dias';

/** Datas de início e fim (inclusive) de cada atalho de período dos relatórios. */
export function periodoPronto(tipo: PeriodoPronto, hoje: string): { de: string; ate: string } {
  const mes = mesDe(hoje);
  switch (tipo) {
    case 'esteMes':
      return { de: primeiroDiaDoMes(mes), ate: ultimoDiaDoMes(mes) };
    case 'mesPassado': {
      const anterior = somarMeses(mes, -1);
      return { de: primeiroDiaDoMes(anterior), ate: ultimoDiaDoMes(anterior) };
    }
    case '7dias':
      return { de: somarDiasIso(hoje, -6), ate: hoje };
    case '30dias':
      return { de: somarDiasIso(hoje, -29), ate: hoje };
  }
}

function somarDiasIso(dataIso: string, dias: number): string {
  const [ano, m, dia] = dataIso.split('-').map(Number);
  return paraIso(ano ?? 1970, m ?? 1, (dia ?? 1) + dias);
}

/** Uma entrada por dia do período, com zero nos dias sem movimento (para o gráfico não pular dias). */
export function preencherDias<T extends { dia: string }>(
  de: string,
  ate: string,
  linhas: readonly T[],
  vazio: (dia: string) => T,
): T[] {
  const porDia = new Map(linhas.map((l) => [l.dia, l]));
  const resultado: T[] = [];
  for (let dia = de; dia <= ate; dia = somarDiasIso(dia, 1)) {
    resultado.push(porDia.get(dia) ?? vazio(dia));
  }
  return resultado;
}
