import {
  agruparPorPeriodo,
  horaNoFuso,
  minutosAte,
  periodoDoHorario,
  podeAlterar,
  unirHorarios,
  type Slot,
} from '../horarios';

const FUSO = 'America/Sao_Paulo';

describe('unirHorarios', () => {
  it('junta slots de barbeiros diferentes no mesmo horário em um só item', () => {
    const slots: Slot[] = [
      { barber_id: 'joao', starts_at: '2026-06-15T13:00:00Z', ends_at: '2026-06-15T13:30:00Z' },
      { barber_id: 'maria', starts_at: '2026-06-15T13:00:00Z', ends_at: '2026-06-15T13:30:00Z' },
    ];
    const resultado = unirHorarios(slots);
    expect(resultado).toHaveLength(1);
    expect(resultado[0]?.barberIds).toEqual(['joao', 'maria']);
  });

  it('não repete o mesmo barbeiro duas vezes no mesmo horário', () => {
    const slots: Slot[] = [
      { barber_id: 'joao', starts_at: '2026-06-15T13:00:00Z', ends_at: '2026-06-15T13:30:00Z' },
      { barber_id: 'joao', starts_at: '2026-06-15T13:00:00Z', ends_at: '2026-06-15T13:30:00Z' },
    ];
    expect(unirHorarios(slots)[0]?.barberIds).toEqual(['joao']);
  });

  it('ordena os horários por início', () => {
    const slots: Slot[] = [
      { barber_id: 'joao', starts_at: '2026-06-15T14:00:00Z', ends_at: '2026-06-15T14:30:00Z' },
      { barber_id: 'joao', starts_at: '2026-06-15T13:00:00Z', ends_at: '2026-06-15T13:30:00Z' },
    ];
    const resultado = unirHorarios(slots);
    expect(resultado.map((h) => h.starts_at)).toEqual([
      '2026-06-15T13:00:00Z',
      '2026-06-15T14:00:00Z',
    ]);
  });

  it('ignora slot com data inválida em vez de quebrar', () => {
    const slots: Slot[] = [
      { barber_id: 'joao', starts_at: 'data-invalida', ends_at: 'data-invalida' },
      { barber_id: 'maria', starts_at: '2026-06-15T13:00:00Z', ends_at: '2026-06-15T13:30:00Z' },
    ];
    expect(unirHorarios(slots)).toHaveLength(1);
  });

  it('devolve lista vazia quando não há slots', () => {
    expect(unirHorarios([])).toEqual([]);
  });
});

describe('horaNoFuso', () => {
  it('converte um instante UTC para a hora local da barbearia', () => {
    // 17:30 UTC = 14:30 em São Paulo (UTC-3, sem horário de verão)
    expect(horaNoFuso('2026-06-15T17:30:00Z', FUSO)).toBe(14);
  });

  it('troca de dia corretamente perto da meia-noite', () => {
    // 02:00 UTC do dia 16 = 23:00 do dia 15 em São Paulo
    expect(horaNoFuso('2026-06-16T02:00:00Z', FUSO)).toBe(23);
  });
});

describe('periodoDoHorario', () => {
  it.each([
    ['2026-06-15T09:00:00-03:00', 'manha'],
    ['2026-06-15T11:59:00-03:00', 'manha'],
    ['2026-06-15T12:00:00-03:00', 'tarde'],
    ['2026-06-15T17:59:00-03:00', 'tarde'],
    ['2026-06-15T18:00:00-03:00', 'noite'],
    ['2026-06-15T23:00:00-03:00', 'noite'],
  ])('classifica %s como %s', (iso, esperado) => {
    expect(periodoDoHorario(iso, FUSO)).toBe(esperado);
  });
});

describe('agruparPorPeriodo', () => {
  it('agrupa e ordena sempre como manhã, tarde e noite', () => {
    const horarios = [
      { starts_at: '2026-06-15T21:00:00-03:00', ends_at: '2026-06-15T21:30:00-03:00', barberIds: ['joao'] },
      { starts_at: '2026-06-15T09:00:00-03:00', ends_at: '2026-06-15T09:30:00-03:00', barberIds: ['joao'] },
      { starts_at: '2026-06-15T14:00:00-03:00', ends_at: '2026-06-15T14:30:00-03:00', barberIds: ['joao'] },
    ];
    const grupos = agruparPorPeriodo(horarios, FUSO);
    expect(grupos.map((g) => g.periodo)).toEqual(['manha', 'tarde', 'noite']);
    expect(grupos[0]?.horarios).toHaveLength(1);
  });

  it('não inclui período sem nenhum horário', () => {
    const horarios = [
      { starts_at: '2026-06-15T09:00:00-03:00', ends_at: '2026-06-15T09:30:00-03:00', barberIds: ['joao'] },
    ];
    const grupos = agruparPorPeriodo(horarios, FUSO);
    expect(grupos).toHaveLength(1);
    expect(grupos[0]?.periodo).toBe('manha');
  });

  it('devolve lista vazia quando não há horários', () => {
    expect(agruparPorPeriodo([], FUSO)).toEqual([]);
  });
});

describe('minutosAte', () => {
  it('calcula minutos no futuro', () => {
    const agora = new Date('2026-06-15T12:00:00Z');
    expect(minutosAte('2026-06-15T13:00:00Z', agora)).toBe(60);
  });

  it('calcula minutos negativos para horário no passado', () => {
    const agora = new Date('2026-06-15T13:00:00Z');
    expect(minutosAte('2026-06-15T12:00:00Z', agora)).toBe(-60);
  });
});

describe('podeAlterar', () => {
  const agora = new Date('2026-06-15T12:00:00Z');

  it('permite quando ainda falta mais que a antecedência mínima', () => {
    expect(podeAlterar('2026-06-15T13:00:00Z', 30, agora)).toBe(true);
  });

  it('bloqueia quando falta menos que a antecedência mínima', () => {
    expect(podeAlterar('2026-06-15T12:10:00Z', 30, agora)).toBe(false);
  });

  it('permite exatamente no limite da antecedência', () => {
    expect(podeAlterar('2026-06-15T12:30:00Z', 30, agora)).toBe(true);
  });
});
