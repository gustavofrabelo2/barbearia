-- =====================================================================
-- Dados de VITRINE da marca demo ("Navalha & Co."): configurações,
-- serviços, barbeiros, expediente e planos.
--
-- NÃO cria nenhuma conta nem senha. Por isso é seguro rodar no projeto
-- Supabase da DEMO do portfólio (cole no SQL Editor do painel).
-- Nunca rode no banco de uma barbearia de verdade: os dados dela são
-- cadastrados pelo admin no próprio site.
--
-- As contas de teste (com senha conhecida) ficam em contas-locais.sql,
-- que só roda no Supabase LOCAL.
-- =====================================================================

-- ---------- Configurações da barbearia ----------
update public.shop_settings set
  shop_name = 'Navalha & Co. Barbearia',
  timezone = 'America/Sao_Paulo',
  business_hours = '{
    "1": [],
    "2": [["09:00", "19:00"]],
    "3": [["09:00", "19:00"]],
    "4": [["09:00", "19:00"]],
    "5": [["09:00", "20:00"]],
    "6": [["09:00", "18:00"]],
    "0": []
  }'::jsonb,
  slot_interval_min = 30,
  min_booking_notice_min = 60,
  min_cancel_notice_min = 120,
  max_booking_days_ahead = 30,
  reminder_hours = '{24,2}',
  no_show_policy = 'Se não puder vir, cancele com pelo menos 2 horas de antecedência. Após 3 faltas sem aviso, novos agendamentos podem ser bloqueados.';

-- ---------- Serviços ----------
insert into public.services (id, name, description, duration_min, price_cents, sort_order) values
  ('20000000-0000-0000-0000-000000000001', 'Corte', 'Corte na tesoura ou máquina, com acabamento.', 30, 4500, 1),
  ('20000000-0000-0000-0000-000000000002', 'Barba', 'Barba desenhada com toalha quente e navalha.', 20, 3000, 2),
  ('20000000-0000-0000-0000-000000000003', 'Sobrancelha', 'Alinhamento na navalha.', 10, 1500, 3),
  ('20000000-0000-0000-0000-000000000004', 'Pezinho', 'Só o acabamento da nuca e laterais.', 15, 2000, 4),
  ('20000000-0000-0000-0000-000000000005', 'Hidratação', 'Hidratação dos fios com massagem.', 20, 2500, 5);

-- ---------- Barbeiros (sem conta vinculada) ----------
insert into public.barbers (id, user_id, display_name, bio, sort_order) values
  ('30000000-0000-0000-0000-000000000001', null, 'Rafael', 'Especialista em degradê e barba.', 1),
  ('30000000-0000-0000-0000-000000000002', null, 'Diego', 'Cortes clássicos e tesoura.', 2),
  ('30000000-0000-0000-0000-000000000003', null, 'Caio', 'Cortes modernos e freestyle.', 3);

-- Rafael e Diego fazem tudo; Caio não faz barba nem hidratação.
insert into public.barber_services (barber_id, service_id)
select b.id, s.id
from public.barbers b
cross join public.services s
where not (
  b.id = '30000000-0000-0000-0000-000000000003'
  and s.id in ('20000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000005')
);

-- Expediente: terça a sábado, 9h-12h e 13h-19h (sábado até 18h). Caio trabalha de terça a sexta.
insert into public.working_hours (barber_id, weekday, start_time, end_time)
select b.id, d, '09:00'::time, '12:00'::time
from public.barbers b cross join generate_series(2, 6) d
where not (b.id = '30000000-0000-0000-0000-000000000003' and d = 6)
union all
select b.id, d, '13:00'::time, case when d = 6 then '18:00'::time else '19:00'::time end
from public.barbers b cross join generate_series(2, 6) d
where not (b.id = '30000000-0000-0000-0000-000000000003' and d = 6);

-- ---------- Planos de assinatura ----------
insert into public.plans (id, name, description, price_cents, billing_interval, services_per_cycle, cancellation_rules, sort_order) values
  ('40000000-0000-0000-0000-000000000001', 'Clube Corte', '2 cortes por mês.', 7990, 'mensal', 2,
   'Sem fidelidade. Cancele quando quiser pelo site; o plano vale até o fim do período já pago e não há reembolso proporcional.', 1),
  ('40000000-0000-0000-0000-000000000002', 'Clube Completo', '4 serviços por mês entre corte e barba.', 13990, 'mensal', 4,
   'Sem fidelidade. Cancele quando quiser pelo site; o plano vale até o fim do período já pago e não há reembolso proporcional.', 2),
  ('40000000-0000-0000-0000-000000000003', 'Ilimitado', 'Corte e barba sem limite no mês.', 19990, 'mensal', null,
   'Sem fidelidade. Cancele quando quiser pelo site; o plano vale até o fim do período já pago e não há reembolso proporcional.', 3);

insert into public.plan_services (plan_id, service_id) values
  ('40000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001'),
  ('40000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000001'),
  ('40000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000002'),
  ('40000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000001'),
  ('40000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000002');
