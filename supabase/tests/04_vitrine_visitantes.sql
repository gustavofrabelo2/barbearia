-- =====================================================================
-- Teste da vitrine pública e da limpeza de contas de visitante.
-- =====================================================================
begin;

-- ---------- Cenário ----------
insert into public.services (id, name, duration_min, price_cents, active) values
  ('a1000000-0000-0000-0000-000000000001', 'Corte', 30, 5000, true),
  ('a1000000-0000-0000-0000-000000000002', 'Serviço desativado', 30, 5000, false);

insert into public.barbers (id, display_name) values
  ('b1000000-0000-0000-0000-000000000001', 'Barbeiro');

-- Visitante antigo (8 dias), visitante novo e um cliente comum antigo.
insert into auth.users (id, is_anonymous, created_at, raw_user_meta_data) values
  ('f1000000-0000-0000-0000-000000000001', true, now() - interval '8 days', '{"full_name":"Visitante"}'),
  ('f1000000-0000-0000-0000-000000000002', true, now() - interval '1 day', '{"full_name":"Visitante"}');
insert into auth.users (id, email, created_at, raw_user_meta_data) values
  ('f1000000-0000-0000-0000-000000000003', 'cliente@t.dev', now() - interval '30 days', '{"full_name":"Cliente"}');

-- Agendamento futuro do visitante antigo: deve ser cancelado antes de apagar a conta.
insert into public.appointments (id, client_id, barber_id, starts_at, ends_at, total_duration_min, total_price_cents) values
  ('d1000000-0000-0000-0000-000000000001', 'f1000000-0000-0000-0000-000000000001',
   'b1000000-0000-0000-0000-000000000001', tests.hora('10:00'), tests.hora('10:30'), 30, 5000);

-- ---------- Vitrine: visitante sem login ----------
reset role;
select set_config('request.jwt.claim.sub', '', true);
set local role anon;

select tests.ok(
  exists (select 1 from public.services where id = 'a1000000-0000-0000-0000-000000000001'),
  'visitante sem login ve servico ativo'
);
select tests.ok(
  not exists (select 1 from public.services where id = 'a1000000-0000-0000-0000-000000000002'),
  'visitante sem login NAO ve servico desativado'
);
select tests.falha(
  $$update public.services set price_cents = 1 where id = 'a1000000-0000-0000-0000-000000000001'$$,
  'permission denied', 'visitante sem login nao altera preco'
);
select tests.falha(
  $$select public.limpar_visitantes_antigos()$$,
  'permission denied', 'visitante sem login nao chama a limpeza'
);

-- ---------- Limpeza ----------
reset role;
select tests.ok(public.limpar_visitantes_antigos() = 1, 'limpeza apaga so 1 conta (o visitante antigo)');
select tests.ok(
  not exists (select 1 from auth.users where id = 'f1000000-0000-0000-0000-000000000001'),
  'visitante com mais de 7 dias foi apagado'
);
select tests.ok(
  exists (select 1 from auth.users where id = 'f1000000-0000-0000-0000-000000000002'),
  'visitante recente continua'
);
select tests.ok(
  exists (select 1 from auth.users where id = 'f1000000-0000-0000-0000-000000000003'),
  'cliente comum antigo nunca e apagado'
);
select tests.ok(
  (select status from public.appointments where id = 'd1000000-0000-0000-0000-000000000001') = 'cancelado',
  'horario futuro do visitante apagado foi liberado (cancelado)'
);

rollback;
