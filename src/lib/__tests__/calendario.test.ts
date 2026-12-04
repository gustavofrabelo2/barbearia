import { describe, expect, it } from 'vitest';

import {
  agruparPorCategoria,
  barbeirosQueFazemTudo,
  cortarPeriodo,
  mesDe,
  nomeDoMes,
  periodoPronto,
  preencherDias,
  semanasDoMes,
  somarMeses,
  ultimoDiaDoMes,
} from '@/lib/calendario';

describe('meses', () => {
  it('pega o mês de uma data e soma meses virando o ano', () => {
    expect(mesDe('2026-12-18')).toBe('2026-12');
    expect(somarMeses('2026-12', 1)).toBe('2027-01');
    expect(somarMeses('2026-01', -1)).toBe('2025-12');
  });

  it('acha o último dia do mês (inclusive fevereiro bissexto)', () => {
    expect(ultimoDiaDoMes('2026-12')).toBe('2026-12-31');
    expect(ultimoDiaDoMes('2028-02')).toBe('2028-02-29');
  });

  it('escreve o nome do mês em português', () => {
    expect(nomeDoMes('2026-03')).toBe('março de 2026');
  });
});

describe('semanasDoMes', () => {
  it('começa no domingo e completa as semanas com dias vizinhos', () => {
    // 1º de dezembro de 2026 é uma terça-feira.
    const semanas = semanasDoMes('2026-12');
    expect(semanas[0]?.[0]).toEqual({ iso: '2026-11-29', dia: 29, doMes: false });
    expect(semanas[0]?.[2]).toEqual({ iso: '2026-12-01', dia: 1, doMes: true });
    expect(semanas.every((s) => s.length === 7)).toBe(true);
    const doMes = semanas.flat().filter((c) => c.doMes);
    expect(doMes).toHaveLength(31);
  });
});

describe('cortarPeriodo', () => {
  it('corta o mês pelos limites permitidos', () => {
    expect(cortarPeriodo('2026-12-01', '2026-12-31', '2026-12-04', '2027-01-03')).toEqual({
      de: '2026-12-04',
      ate: '2026-12-31',
    });
  });

  it('devolve null quando o mês está todo fora do permitido', () => {
    expect(cortarPeriodo('2027-02-01', '2027-02-28', '2026-12-04', '2027-01-03')).toBeNull();
  });
});

describe('agruparPorCategoria', () => {
  it('agrupa na ordem em que aparecem, juntando maiúsculas e minúsculas, e deixa sem categoria no fim', () => {
    const grupos = agruparPorCategoria(
      [
        { id: 1, category: 'Cabelo' },
        { id: 2, category: '' },
        { id: 3, category: 'Barba' },
        { id: 4, category: 'cabelo ' },
      ],
      'Outros',
    );
    expect(grupos.map((g) => g.categoria)).toEqual(['Cabelo', 'Barba', 'Outros']);
    expect(grupos[0]?.itens.map((i) => i.id)).toEqual([1, 4]);
  });
});

describe('barbeirosQueFazemTudo', () => {
  it('só mantém quem faz todos os serviços escolhidos', () => {
    const barbeiros = [{ id: 'a' }, { id: 'b' }];
    const faz = [
      { barber_id: 'a', service_id: 'corte' },
      { barber_id: 'a', service_id: 'barba' },
      { barber_id: 'b', service_id: 'corte' },
    ];
    expect(barbeirosQueFazemTudo(barbeiros, faz, ['corte', 'barba']).map((b) => b.id)).toEqual([
      'a',
    ]);
    expect(barbeirosQueFazemTudo(barbeiros, faz, ['corte']).map((b) => b.id)).toEqual(['a', 'b']);
  });
});

describe('periodoPronto', () => {
  it('monta este mês, mês passado e os últimos dias', () => {
    expect(periodoPronto('esteMes', '2026-12-04')).toEqual({ de: '2026-12-01', ate: '2026-12-31' });
    expect(periodoPronto('mesPassado', '2027-01-10')).toEqual({
      de: '2026-12-01',
      ate: '2026-12-31',
    });
    expect(periodoPronto('7dias', '2026-12-04')).toEqual({ de: '2026-11-28', ate: '2026-12-04' });
    expect(periodoPronto('30dias', '2026-12-04')).toEqual({ de: '2026-11-05', ate: '2026-12-04' });
  });
});

describe('preencherDias', () => {
  it('completa com zero os dias sem movimento', () => {
    const dias = preencherDias(
      '2026-12-01',
      '2026-12-03',
      [{ dia: '2026-12-02', valor: 5 }],
      (dia) => ({
        dia,
        valor: 0,
      }),
    );
    expect(dias.map((d) => d.valor)).toEqual([0, 5, 0]);
  });
});
