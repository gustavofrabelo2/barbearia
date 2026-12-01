import { brand } from '@/brand';

/**
 * Formatação de valores para exibição.
 * Datas são guardadas em UTC no banco e SEMPRE exibidas no fuso da barbearia
 * (brand.timezone), não no fuso do celular.
 */

const FUSO = brand.timezone;
const LOCALE = 'pt-BR';

const fmtPreco = new Intl.NumberFormat(LOCALE, { style: 'currency', currency: 'BRL' });
const fmtHora = new Intl.DateTimeFormat(LOCALE, {
  hour: '2-digit',
  minute: '2-digit',
  timeZone: FUSO,
});
const fmtDataLonga = new Intl.DateTimeFormat(LOCALE, {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: FUSO,
});
const fmtDataCurta = new Intl.DateTimeFormat(LOCALE, {
  day: '2-digit',
  month: '2-digit',
  timeZone: FUSO,
});
const fmtDataCompleta = new Intl.DateTimeFormat(LOCALE, {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: FUSO,
});
// en-CA devolve no formato AAAA-MM-DD
const fmtDataIso = new Intl.DateTimeFormat('en-CA', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  timeZone: FUSO,
});

/** 4500 -> "R$ 45,00" */
export function formatarPreco(centavos: number): string {
  return fmtPreco.format(centavos / 100);
}

/** 50 -> "50 min" | 90 -> "1h 30min" */
export function formatarDuracao(minutos: number): string {
  if (minutos < 60) return `${minutos} min`;
  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  return resto ? `${horas}h ${resto}min` : `${horas}h`;
}

/** "14:30" */
export function formatarHora(iso: string): string {
  return fmtHora.format(new Date(iso));
}

/** "terça-feira, 18 de novembro" */
export function formatarDataLonga(iso: string): string {
  return fmtDataLonga.format(new Date(iso));
}

/** "18/11" */
export function formatarDataCurta(iso: string): string {
  return fmtDataCurta.format(new Date(iso));
}

/** "18/11/2026" */
export function formatarDataCompleta(iso: string): string {
  return fmtDataCompleta.format(new Date(iso));
}

/** "18/11/2026" a partir de uma data sem hora ("2026-11-18"), sem deslocar o dia. */
export function formatarDataSemHora(dataIso: string): string {
  const [ano, mes, dia] = dataIso.split('-');
  return `${dia}/${mes}/${ano}`;
}

/** Dia de hoje (ou da data informada) no fuso da barbearia, como "AAAA-MM-DD". */
export function dataLocal(data: Date = new Date()): string {
  return fmtDataIso.format(data);
}

/** Soma dias a uma data "AAAA-MM-DD". */
export function somarDias(dataIso: string, dias: number): string {
  const [ano, mes, dia] = dataIso.split('-').map(Number);
  return new Date(Date.UTC(ano ?? 1970, (mes ?? 1) - 1, (dia ?? 1) + dias))
    .toISOString()
    .slice(0, 10);
}

const DIAS_CURTOS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const DIAS_LONGOS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const MESES_CURTOS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

export interface InfoDoDia {
  iso: string;
  /** 0 = domingo */
  diaDaSemana: number;
  diaSemanaCurto: string;
  diaSemanaLongo: string;
  dia: number;
  mesCurto: string;
}

/** Partes de uma data "AAAA-MM-DD" para montar o carrossel de dias. */
export function infoDoDia(dataIso: string): InfoDoDia {
  const [ano, mes, dia] = dataIso.split('-').map(Number);
  const data = new Date(Date.UTC(ano ?? 1970, (mes ?? 1) - 1, dia ?? 1));
  const diaDaSemana = data.getUTCDay();
  return {
    iso: dataIso,
    diaDaSemana,
    diaSemanaCurto: DIAS_CURTOS[diaDaSemana] ?? '',
    diaSemanaLongo: DIAS_LONGOS[diaDaSemana] ?? '',
    dia: data.getUTCDate(),
    mesCurto: MESES_CURTOS[data.getUTCMonth()] ?? '',
  };
}

/** Lista de dias a partir de hoje, para o carrossel. */
export function proximosDias(quantidade: number, inicio: string = dataLocal()): InfoDoDia[] {
  return Array.from({ length: quantidade }, (_, i) => infoDoDia(somarDias(inicio, i)));
}

export function nomeDoDiaDaSemana(diaDaSemana: number): string {
  return DIAS_LONGOS[diaDaSemana] ?? '';
}

/** "11999990001" -> "(11) 99999-0001" */
export function formatarTelefone(valor: string | null | undefined): string {
  const numeros = (valor ?? '').replace(/\D/g, '').slice(0, 11);
  if (numeros.length <= 2) return numeros;
  if (numeros.length <= 6) return `(${numeros.slice(0, 2)}) ${numeros.slice(2)}`;
  if (numeros.length <= 10) {
    return `(${numeros.slice(0, 2)}) ${numeros.slice(2, 6)}-${numeros.slice(6)}`;
  }
  return `(${numeros.slice(0, 2)}) ${numeros.slice(2, 7)}-${numeros.slice(7)}`;
}

export function apenasNumeros(valor: string): string {
  return valor.replace(/\D/g, '');
}

/** "Rafael Barbeiro" -> "RB" */
export function iniciais(nome: string | null | undefined): string {
  const partes = (nome ?? '').trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return '?';
  const primeira = partes[0]?.[0] ?? '';
  const ultima = partes.length > 1 ? (partes[partes.length - 1]?.[0] ?? '') : '';
  return (primeira + ultima).toUpperCase();
}

/** "Rafael Barbeiro" -> "Rafael" */
export function primeiroNome(nome: string | null | undefined): string {
  return (nome ?? '').trim().split(/\s+/)[0] ?? '';
}
