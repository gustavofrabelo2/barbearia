/**
 * Funções puras da área do admin (sem rede, testáveis).
 * Quem busca e grava dados é `src/features/admin/api.ts`.
 */

// ---------- Dinheiro ----------

/**
 * Texto digitado pelo admin -> centavos.
 * Aceita "45", "45,5", "45,50", "R$ 1.234,56" e "45.50". Devolve null se não for um valor válido.
 */
export function reaisParaCentavos(texto: string): number | null {
  let limpo = texto.replace(/R\$/i, '').replace(/\s/g, '');
  if (limpo === '') return null;
  if (limpo.includes(',')) {
    // Formato brasileiro: ponto separa milhar, vírgula separa centavos.
    limpo = limpo.replace(/\./g, '').replace(',', '.');
  }
  if (!/^\d+(\.\d{1,2})?$/.test(limpo)) return null;
  return Math.round(Number(limpo) * 100);
}

/** 4500 -> "45,00" (para preencher o campo de preço). */
export function centavosParaTexto(centavos: number): string {
  return (centavos / 100).toFixed(2).replace('.', ',');
}

// ---------- Datas no fuso da barbearia ----------

/** Diferença (em minutos) entre o relógio do fuso e o UTC naquele instante. Ex.: São Paulo = -180. */
function deslocamentoEmMinutos(instante: Date, fuso: string): number {
  const partes = new Intl.DateTimeFormat('en-US', {
    timeZone: fuso,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(instante);
  const valor = (tipo: Intl.DateTimeFormatPartTypes) => Number(partes.find((p) => p.type === tipo)?.value ?? 0);
  const comoSeFosseUtc = Date.UTC(
    valor('year'),
    valor('month') - 1,
    valor('day'),
    valor('hour'),
    valor('minute'),
    valor('second'),
  );
  return Math.round((comoSeFosseUtc - instante.getTime()) / 60000);
}

/** Instante (ISO em UTC) da meia-noite do dia "AAAA-MM-DD" no fuso informado. */
export function inicioDoDiaNoFuso(dataIso: string, fuso: string): string {
  const [ano, mes, dia] = dataIso.split('-').map(Number);
  const meiaNoiteUtc = Date.UTC(ano ?? 1970, (mes ?? 1) - 1, dia ?? 1);
  // Duas passadas para acertar dias de troca de horário de verão.
  let instante = meiaNoiteUtc - deslocamentoEmMinutos(new Date(meiaNoiteUtc), fuso) * 60000;
  instante = meiaNoiteUtc - deslocamentoEmMinutos(new Date(instante), fuso) * 60000;
  return new Date(instante).toISOString();
}

/**
 * "2026-12-25T09:00" (campo datetime-local) lido no fuso da barbearia -> ISO em UTC.
 * Assim a folga cai no horário da barbearia mesmo se o admin estiver em outro fuso.
 */
export function dataHoraNoFusoParaIso(valor: string, fuso: string): string {
  const [data = '', hora = '00:00'] = valor.split('T');
  const [h = 0, m = 0] = hora.split(':').map(Number);
  const meiaNoite = new Date(inicioDoDiaNoFuso(data, fuso)).getTime();
  return new Date(meiaNoite + (h * 60 + m) * 60000).toISOString();
}

// ---------- Expediente semanal ----------

export interface Intervalo {
  /** "09:00" */
  inicio: string;
  /** "12:00" */
  fim: string;
}

/** Posição 0 = domingo ... 6 = sábado. Cada dia pode ter vários intervalos (manhã e tarde). */
export type SemanaDeTrabalho = Intervalo[][];

export interface LinhaExpediente {
  weekday: number;
  start_time: string;
  end_time: string;
}

export function semanaVazia(): SemanaDeTrabalho {
  return Array.from({ length: 7 }, () => []);
}

/** Linhas do banco ("09:00:00") -> semana organizada por dia, intervalos em ordem. */
export function montarSemana(linhas: readonly LinhaExpediente[]): SemanaDeTrabalho {
  const semana = semanaVazia();
  for (const linha of linhas) {
    semana[linha.weekday]?.push({ inicio: linha.start_time.slice(0, 5), fim: linha.end_time.slice(0, 5) });
  }
  for (const dia of semana) dia.sort((a, b) => a.inicio.localeCompare(b.inicio));
  return semana;
}

/** Semana -> formato que a função `admin_salvar_barbeiro` do banco espera. */
export function semanaParaEnvio(semana: SemanaDeTrabalho): { dia: number; inicio: string; fim: string }[] {
  return semana.flatMap((intervalos, dia) => intervalos.map((i) => ({ dia, inicio: i.inicio, fim: i.fim })));
}

export type ProblemaNoExpediente = { dia: number; tipo: 'invalido' | 'sobreposto' } | null;

/**
 * Confere a semana antes de enviar (o banco confere de novo; aqui é só para
 * mostrar o erro no dia certo). "HH:MM" compara certo como texto.
 */
export function conferirSemana(semana: SemanaDeTrabalho): ProblemaNoExpediente {
  const formato = /^([01]\d|2[0-3]):[0-5]\d$/;
  for (let dia = 0; dia < semana.length; dia += 1) {
    const intervalos = [...(semana[dia] ?? [])].sort((a, b) => a.inicio.localeCompare(b.inicio));
    for (const i of intervalos) {
      if (!formato.test(i.inicio) || !formato.test(i.fim) || i.inicio >= i.fim) return { dia, tipo: 'invalido' };
    }
    for (let k = 1; k < intervalos.length; k += 1) {
      const anterior = intervalos[k - 1];
      const atual = intervalos[k];
      if (anterior && atual && atual.inicio < anterior.fim) return { dia, tipo: 'sobreposto' };
    }
  }
  return null;
}
