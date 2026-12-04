-- =====================================================================
-- 12. Agendamento melhor (fase D3)
--
-- 1) Categoria do serviço (ex.: "Cabelo", "Barba"), para agrupar na tela.
--    É só um texto livre na própria tabela: não precisa de tabela nova
--    (nem de política nova) e o admin escreve o que quiser.
-- 2) get_available_days: quais dias de um período têm pelo menos um horário
--    livre. Usada pelo calendário do mês (dias sem horário ficam apagados).
--    A regra continua sendo a mesma de get_available_slots.
-- 3) restaurar_demo passa a devolver também as categorias da vitrine.
-- =====================================================================

alter table public.services
  add column category text not null default ''
  check (char_length(category) <= 40);

-- ---------- Dias com horário livre ----------
create or replace function public.get_available_days(
  p_service_ids uuid[],
  p_from date,
  p_to date,
  p_barber_id uuid default null
)
returns setof date
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_dia date;
begin
  if auth.uid() is null then
    raise exception 'NAO_AUTENTICADO';
  end if;
  -- Limite para ninguém pedir um período enorme e pesar o banco.
  if p_from is null or p_to is null or p_to < p_from or p_to - p_from > 62 then
    raise exception 'PERIODO_INVALIDO';
  end if;

  v_dia := p_from;
  while v_dia <= p_to loop
    if exists (
      select 1 from public._calcular_horarios(p_service_ids, v_dia, p_barber_id, false, null)
    ) then
      return next v_dia;
    end if;
    v_dia := v_dia + 1;
  end loop;
end;
$$;

revoke execute on function public.get_available_days(uuid[], date, date, uuid) from public, anon;
grant execute on function public.get_available_days(uuid[], date, date, uuid) to authenticated, service_role;

-- ---------- Restaurar a vitrine da demo (agora com categorias) ----------
create or replace function public.restaurar_demo()
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not coalesce((select demo_mode from public.shop_settings limit 1), false) then
    return;
  end if;

  update public.shop_settings set
    shop_name = 'Navalha & Co. Barbearia',
    timezone = 'America/Sao_Paulo',
    business_hours = '{"1": [], "2": [["09:00", "19:00"]], "3": [["09:00", "19:00"]], "4": [["09:00", "19:00"]],
                       "5": [["09:00", "20:00"]], "6": [["09:00", "18:00"]], "0": []}'::jsonb,
    slot_interval_min = 30,
    min_booking_notice_min = 60,
    min_cancel_notice_min = 120,
    max_booking_days_ahead = 30,
    reminder_hours = '{24,2}',
    no_show_policy = 'Se não puder vir, cancele com pelo menos 2 horas de antecedência. Após 3 faltas sem aviso, novos agendamentos podem ser bloqueados.';

  -- Serviços da vitrine (ids fixos). Os criados por visitantes somem
  -- (ou ficam desativados, se já tiverem agendamento ligado a eles).
  insert into public.services (id, name, description, duration_min, price_cents, sort_order, active, photo_url, category) values
    ('20000000-0000-0000-0000-000000000001', 'Corte', 'Corte na tesoura ou máquina, com acabamento.', 30, 4500, 1, true, null, 'Cabelo'),
    ('20000000-0000-0000-0000-000000000002', 'Barba', 'Barba desenhada com toalha quente e navalha.', 20, 3000, 2, true, null, 'Barba'),
    ('20000000-0000-0000-0000-000000000003', 'Sobrancelha', 'Alinhamento na navalha.', 10, 1500, 3, true, null, 'Acabamento'),
    ('20000000-0000-0000-0000-000000000004', 'Pezinho', 'Só o acabamento da nuca e laterais.', 15, 2000, 4, true, null, 'Acabamento'),
    ('20000000-0000-0000-0000-000000000005', 'Hidratação', 'Hidratação dos fios com massagem.', 20, 2500, 5, true, null, 'Cabelo')
  on conflict (id) do update set
    name = excluded.name, description = excluded.description, duration_min = excluded.duration_min,
    price_cents = excluded.price_cents, sort_order = excluded.sort_order, active = true, photo_url = null,
    category = excluded.category;
  delete from public.services s
  where s.id::text not like '20000000-0000-0000-0000-00000000000_'
    and not exists (select 1 from public.appointment_services x where x.service_id = s.id);
  update public.services set active = false
  where id::text not like '20000000-0000-0000-0000-00000000000_';

  -- Barbeiros da vitrine
  insert into public.barbers (id, user_id, display_name, bio, sort_order, active, avatar_url) values
    ('30000000-0000-0000-0000-000000000001', null, 'Rafael', 'Especialista em degradê e barba.', 1, true, null),
    ('30000000-0000-0000-0000-000000000002', null, 'Diego', 'Cortes clássicos e tesoura.', 2, true, null),
    ('30000000-0000-0000-0000-000000000003', null, 'Caio', 'Cortes modernos e freestyle.', 3, true, null)
  on conflict (id) do update set
    display_name = excluded.display_name, bio = excluded.bio, sort_order = excluded.sort_order,
    active = true, avatar_url = null;
  delete from public.barbers b
  where b.id::text not like '30000000-0000-0000-0000-00000000000_'
    and not exists (select 1 from public.appointments a where a.barber_id = b.id);
  update public.barbers set active = false
  where id::text not like '30000000-0000-0000-0000-00000000000_';

  -- Quem faz o quê: Rafael e Diego fazem tudo; Caio não faz barba nem hidratação.
  delete from public.barber_services;
  insert into public.barber_services (barber_id, service_id)
  select b.id, s.id
  from public.barbers b cross join public.services s
  where b.id::text like '30000000-0000-0000-0000-00000000000_'
    and s.id::text like '20000000-0000-0000-0000-00000000000_'
    and not (
      b.id = '30000000-0000-0000-0000-000000000003'
      and s.id in ('20000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000005')
    );

  -- Expediente: terça a sábado, 9h-12h e 13h-19h (sábado até 18h). Caio de terça a sexta.
  delete from public.working_hours;
  insert into public.working_hours (barber_id, weekday, start_time, end_time)
  select b.id, d, '09:00'::time, '12:00'::time
  from public.barbers b cross join generate_series(2, 6) d
  where b.id::text like '30000000-0000-0000-0000-00000000000_'
    and not (b.id = '30000000-0000-0000-0000-000000000003' and d = 6)
  union all
  select b.id, d, '13:00'::time, case when d = 6 then '18:00'::time else '19:00'::time end
  from public.barbers b cross join generate_series(2, 6) d
  where b.id::text like '30000000-0000-0000-0000-00000000000_'
    and not (b.id = '30000000-0000-0000-0000-000000000003' and d = 6);

  delete from public.time_off;

  -- Planos
  insert into public.plans (id, name, description, price_cents, billing_interval, services_per_cycle, cancellation_rules, sort_order, active) values
    ('40000000-0000-0000-0000-000000000001', 'Clube Corte', '2 cortes por mês.', 7990, 'mensal', 2,
     'Sem fidelidade. Cancele quando quiser pelo site; o plano vale até o fim do período já pago e não há reembolso proporcional.', 1, true),
    ('40000000-0000-0000-0000-000000000002', 'Clube Completo', '4 serviços por mês entre corte e barba.', 13990, 'mensal', 4,
     'Sem fidelidade. Cancele quando quiser pelo site; o plano vale até o fim do período já pago e não há reembolso proporcional.', 2, true),
    ('40000000-0000-0000-0000-000000000003', 'Ilimitado', 'Corte e barba sem limite no mês.', 19990, 'mensal', null,
     'Sem fidelidade. Cancele quando quiser pelo site; o plano vale até o fim do período já pago e não há reembolso proporcional.', 3, true)
  on conflict (id) do update set
    name = excluded.name, description = excluded.description, price_cents = excluded.price_cents,
    billing_interval = excluded.billing_interval, services_per_cycle = excluded.services_per_cycle,
    cancellation_rules = excluded.cancellation_rules, sort_order = excluded.sort_order, active = true;
  delete from public.plan_services;
  insert into public.plan_services (plan_id, service_id) values
    ('40000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001'),
    ('40000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000001'),
    ('40000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000002'),
    ('40000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000001'),
    ('40000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000002');
end;
$$;

revoke execute on function public.restaurar_demo() from public, anon, authenticated;
grant execute on function public.restaurar_demo() to service_role;
