import { montarAgendamentos, separarProximosEHistorico, type AgendamentoCompleto } from '../agendamentos';

describe('montarAgendamentos', () => {
  it('junta cada agendamento com seus serviços e o nome do barbeiro', () => {
    const resultado = montarAgendamentos(
      [
        {
          id: 'a1',
          starts_at: '2026-12-10T12:00:00.000Z',
          ends_at: '2026-12-10T12:30:00.000Z',
          status: 'agendado',
          total_price_cents: 4500,
          total_duration_min: 30,
          barber_id: 'b1',
        },
      ],
      [
        { appointment_id: 'a1', service_id: 's1', service_name: 'Corte', price_cents: 4500, covered_by_plan: false },
      ],
      [{ id: 'b1', display_name: 'Rafael' }],
    );

    expect(resultado).toEqual([
      {
        id: 'a1',
        startsAt: '2026-12-10T12:00:00.000Z',
        endsAt: '2026-12-10T12:30:00.000Z',
        status: 'agendado',
        totalPriceCents: 4500,
        totalDurationMin: 30,
        barberId: 'b1',
        barberNome: 'Rafael',
        servicos: [{ id: 's1', nome: 'Corte', precoCents: 4500, cobertoPeloPlano: false }],
      },
    ]);
  });

  it('agendamento sem serviço encontrado vem com lista vazia e barbeiro sem nome vem como string vazia', () => {
    const resultado = montarAgendamentos(
      [
        {
          id: 'a1',
          starts_at: '2026-12-10T12:00:00.000Z',
          ends_at: '2026-12-10T12:30:00.000Z',
          status: 'agendado',
          total_price_cents: 0,
          total_duration_min: 30,
          barber_id: 'b-desconhecido',
        },
      ],
      [],
      [],
    );

    expect(resultado[0]?.servicos).toEqual([]);
    expect(resultado[0]?.barberNome).toBe('');
  });
});

describe('separarProximosEHistorico', () => {
  const agora = new Date('2026-12-10T10:00:00.000Z');

  function agendamento(
    status: 'agendado' | 'concluido' | 'cancelado' | 'falta',
    startsAt: string,
  ): AgendamentoCompleto {
    return {
      id: `${status}-${startsAt}`,
      startsAt,
      endsAt: startsAt,
      status,
      totalPriceCents: 0,
      totalDurationMin: 30,
      barberId: 'b1',
      barberNome: '',
      servicos: [],
    };
  }

  it('agendado no futuro vai para próximos', () => {
    const { proximos, historico } = separarProximosEHistorico(
      [agendamento('agendado', '2026-12-11T10:00:00.000Z')],
      agora,
    );
    expect(proximos).toHaveLength(1);
    expect(historico).toHaveLength(0);
  });

  it('agendado no passado vai para histórico (faltou passar pelo banco, mas a tela não deve travar nisso)', () => {
    const { proximos, historico } = separarProximosEHistorico(
      [agendamento('agendado', '2026-12-09T10:00:00.000Z')],
      agora,
    );
    expect(proximos).toHaveLength(0);
    expect(historico).toHaveLength(1);
  });

  it('cancelado, concluído e falta vão para histórico mesmo no futuro', () => {
    const { proximos, historico } = separarProximosEHistorico(
      [
        agendamento('cancelado', '2026-12-11T10:00:00.000Z'),
        agendamento('concluido', '2026-12-11T10:00:00.000Z'),
        agendamento('falta', '2026-12-11T10:00:00.000Z'),
      ],
      agora,
    );
    expect(proximos).toHaveLength(0);
    expect(historico).toHaveLength(3);
  });
});
