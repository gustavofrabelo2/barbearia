import {
  centavosParaTexto,
  conferirSemana,
  dataHoraNoFusoParaIso,
  inicioDoDiaNoFuso,
  montarSemana,
  reaisParaCentavos,
  semanaParaEnvio,
  semanaVazia,
} from '@/lib/admin';

describe('reaisParaCentavos', () => {
  it.each([
    ['45', 4500],
    ['45,5', 4550],
    ['45,50', 4550],
    ['45.50', 4550],
    ['R$ 1.234,56', 123456],
    [' 0 ', 0],
  ])('"%s" -> %i', (texto, esperado) => {
    expect(reaisParaCentavos(texto)).toBe(esperado);
  });

  it.each(['', 'abc', '45,555', '-10', '1,2,3'])('"%s" é inválido', (texto) => {
    expect(reaisParaCentavos(texto)).toBeNull();
  });
});

describe('centavosParaTexto', () => {
  it('formata com vírgula e duas casas', () => {
    expect(centavosParaTexto(4500)).toBe('45,00');
    expect(centavosParaTexto(4550)).toBe('45,50');
    expect(centavosParaTexto(5)).toBe('0,05');
  });
});

describe('inicioDoDiaNoFuso', () => {
  it('São Paulo (UTC-3): meia-noite local = 03:00 UTC', () => {
    expect(inicioDoDiaNoFuso('2026-12-03', 'America/Sao_Paulo')).toBe('2026-12-03T03:00:00.000Z');
  });
  it('UTC', () => {
    expect(inicioDoDiaNoFuso('2026-12-03', 'UTC')).toBe('2026-12-03T00:00:00.000Z');
  });
  it('fuso à frente do UTC (Tóquio) cai no dia anterior em UTC', () => {
    expect(inicioDoDiaNoFuso('2026-12-03', 'Asia/Tokyo')).toBe('2026-12-02T15:00:00.000Z');
  });
});

describe('dataHoraNoFusoParaIso', () => {
  it('lê o horário no fuso da barbearia', () => {
    expect(dataHoraNoFusoParaIso('2026-12-25T09:30', 'America/Sao_Paulo')).toBe('2026-12-25T12:30:00.000Z');
  });
});

describe('expediente', () => {
  it('monta a semana a partir das linhas do banco, em ordem', () => {
    const semana = montarSemana([
      { weekday: 2, start_time: '13:00:00', end_time: '19:00:00' },
      { weekday: 2, start_time: '09:00:00', end_time: '12:00:00' },
      { weekday: 6, start_time: '09:00:00', end_time: '18:00:00' },
    ]);
    expect(semana[2]).toEqual([
      { inicio: '09:00', fim: '12:00' },
      { inicio: '13:00', fim: '19:00' },
    ]);
    expect(semana[6]).toEqual([{ inicio: '09:00', fim: '18:00' }]);
    expect(semana[0]).toEqual([]);
  });

  it('converte para o formato do banco', () => {
    const semana = semanaVazia();
    semana[1] = [{ inicio: '09:00', fim: '12:00' }];
    expect(semanaParaEnvio(semana)).toEqual([{ dia: 1, inicio: '09:00', fim: '12:00' }]);
  });

  it('aceita manhã e tarde no mesmo dia', () => {
    const semana = semanaVazia();
    semana[2] = [
      { inicio: '13:00', fim: '19:00' },
      { inicio: '09:00', fim: '12:00' },
    ];
    expect(conferirSemana(semana)).toBeNull();
  });

  it('aponta fim antes do início', () => {
    const semana = semanaVazia();
    semana[3] = [{ inicio: '18:00', fim: '09:00' }];
    expect(conferirSemana(semana)).toEqual({ dia: 3, tipo: 'invalido' });
  });

  it('aponta horário mal digitado', () => {
    const semana = semanaVazia();
    semana[4] = [{ inicio: '9', fim: '12:00' }];
    expect(conferirSemana(semana)).toEqual({ dia: 4, tipo: 'invalido' });
  });

  it('aponta intervalos sobrepostos', () => {
    const semana = semanaVazia();
    semana[5] = [
      { inicio: '09:00', fim: '13:00' },
      { inicio: '12:00', fim: '18:00' },
    ];
    expect(conferirSemana(semana)).toEqual({ dia: 5, tipo: 'sobreposto' });
  });

  it('intervalos encostados (12:00 fim e 12:00 início) são permitidos', () => {
    const semana = semanaVazia();
    semana[5] = [
      { inicio: '09:00', fim: '12:00' },
      { inicio: '12:00', fim: '18:00' },
    ];
    expect(conferirSemana(semana)).toBeNull();
  });
});
