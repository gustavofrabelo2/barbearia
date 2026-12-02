import {
  apenasNumeros,
  dataLocal,
  formatarDataCompleta,
  formatarDataCurta,
  formatarDataLonga,
  formatarDataSemHora,
  formatarDuracao,
  formatarHora,
  formatarPreco,
  formatarTelefone,
  infoDoDia,
  iniciais,
  nomeDoDiaDaSemana,
  primeiroNome,
  proximosDias,
  somarDias,
} from '../formato';

// Dependendo da versão do ICU do ambiente, o Intl pode usar um espaço fixo
// (NBSP) entre "R$" e o valor. Normalizamos para o teste não ficar frágil
// por causa de um caractere invisível.
function semEspacoFixo(texto: string): string {
  return texto.replace(/\u00A0/g, ' ');
}

describe('formatarPreco', () => {
  it('formata centavos como reais', () => {
    expect(semEspacoFixo(formatarPreco(4500))).toBe('R$ 45,00');
  });

  it('formata valores com centavos quebrados', () => {
    expect(semEspacoFixo(formatarPreco(999))).toBe('R$ 9,99');
  });

  it('formata zero', () => {
    expect(semEspacoFixo(formatarPreco(0))).toBe('R$ 0,00');
  });
});

describe('formatarDuracao', () => {
  it.each([
    [30, '30 min'],
    [59, '59 min'],
    [60, '1h'],
    [90, '1h 30min'],
    [125, '2h 5min'],
  ])('%i minutos -> %s', (minutos, esperado) => {
    expect(formatarDuracao(minutos)).toBe(esperado);
  });
});

describe('formatação de data e hora no fuso da barbearia (America/Sao_Paulo)', () => {
  const instante = '2026-06-15T17:30:00Z'; // 14:30 em São Paulo

  it('formatarHora devolve HH:mm local', () => {
    expect(formatarHora(instante)).toBe('14:30');
  });

  it('formatarDataLonga devolve dia da semana e mês por extenso', () => {
    expect(formatarDataLonga(instante)).toBe('segunda-feira, 15 de junho');
  });

  it('formatarDataCurta devolve dd/mm', () => {
    expect(formatarDataCurta(instante)).toBe('15/06');
  });

  it('formatarDataCompleta devolve dd/mm/aaaa', () => {
    expect(formatarDataCompleta(instante)).toBe('15/06/2026');
  });

  it('não muda de dia perto da meia-noite UTC', () => {
    // 02:00 UTC do dia 16 ainda é 23:00 do dia 15 em São Paulo
    expect(formatarDataCurta('2026-06-16T02:00:00Z')).toBe('15/06');
  });
});

describe('formatarDataSemHora', () => {
  it('converte "AAAA-MM-DD" para "DD/MM/AAAA" sem passar por fuso', () => {
    expect(formatarDataSemHora('2026-06-15')).toBe('15/06/2026');
  });
});

describe('dataLocal e somarDias', () => {
  it('dataLocal devolve o dia no formato AAAA-MM-DD', () => {
    expect(dataLocal(new Date('2026-06-15T17:30:00Z'))).toBe('2026-06-15');
  });

  it('somarDias soma dias simples', () => {
    expect(somarDias('2026-06-15', 1)).toBe('2026-06-16');
  });

  it('somarDias atravessa o fim do mês', () => {
    expect(somarDias('2026-06-30', 1)).toBe('2026-07-01');
  });

  it('somarDias aceita números negativos', () => {
    expect(somarDias('2026-06-15', -1)).toBe('2026-06-14');
  });
});

describe('infoDoDia e proximosDias', () => {
  it('monta as partes de uma data para o carrossel', () => {
    const info = infoDoDia('2026-06-15'); // segunda-feira
    expect(info).toMatchObject({
      iso: '2026-06-15',
      diaDaSemana: 1,
      diaSemanaCurto: 'seg',
      diaSemanaLongo: 'segunda',
      dia: 15,
      mesCurto: 'jun',
    });
  });

  it('proximosDias gera a quantidade pedida a partir do início', () => {
    const dias = proximosDias(3, '2026-06-15');
    expect(dias.map((d) => d.iso)).toEqual(['2026-06-15', '2026-06-16', '2026-06-17']);
  });
});

describe('nomeDoDiaDaSemana', () => {
  it('devolve o nome do dia pelo número (0 = domingo)', () => {
    expect(nomeDoDiaDaSemana(0)).toBe('domingo');
    expect(nomeDoDiaDaSemana(6)).toBe('sábado');
  });
});

describe('formatarTelefone', () => {
  it.each([
    ['', ''],
    ['11', '11'],
    ['119999', '(11) 9999'],
    ['11999990001', '(11) 99999-0001'],
    ['abc11999990001xyz', '(11) 99999-0001'],
  ])('formata "%s" como "%s"', (entrada, esperado) => {
    expect(formatarTelefone(entrada)).toBe(esperado);
  });

  it('lida com undefined/null sem quebrar', () => {
    expect(formatarTelefone(undefined)).toBe('');
    expect(formatarTelefone(null)).toBe('');
  });

  it('corta além de 11 dígitos', () => {
    expect(formatarTelefone('119999900019999')).toBe('(11) 99999-0001');
  });
});

describe('apenasNumeros', () => {
  it('remove tudo que não é dígito', () => {
    expect(apenasNumeros('(11) 99999-0001')).toBe('11999990001');
  });
});

describe('iniciais', () => {
  it('pega a primeira letra do primeiro e do último nome', () => {
    expect(iniciais('Rafael Barbeiro')).toBe('RB');
  });

  it('usa só uma letra quando há um único nome', () => {
    expect(iniciais('Rafael')).toBe('R');
  });

  it('devolve "?" quando não há nome', () => {
    expect(iniciais(undefined)).toBe('?');
    expect(iniciais(null)).toBe('?');
    expect(iniciais('   ')).toBe('?');
  });
});

describe('primeiroNome', () => {
  it('pega só o primeiro nome', () => {
    expect(primeiroNome('Rafael Barbeiro')).toBe('Rafael');
  });

  it('devolve vazio quando não há nome', () => {
    expect(primeiroNome(undefined)).toBe('');
  });
});
