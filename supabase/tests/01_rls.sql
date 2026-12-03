-- =====================================================================
-- Teste de RLS: prova que um cliente NÃO lê nem altera dados de outro,
-- que ninguém muda o próprio papel e que só o servidor mexe em pagamento.
-- =====================================================================
begin;

-- ---------- Cenário ----------
select tests.criar_usuario('ana@t.dev', 'Ana');
select tests.criar_usuario('bruno@t.dev', 'Bruno');
select tests.criar_usuario('barb1@t.dev', 'Barbeiro Um');
select tests.criar_usuario('barb2@t.dev', 'Barbeiro Dois');
select tests.criar_usuario('admin@t.dev', 'Admin');

update public.user_roles set role = 'admin' where user_id = tests.uid('admin@t.dev');
update public.user_roles set role = 'barbeiro'
where user_id in (tests.uid('barb1@t.dev'), tests.uid('barb2@t.dev'));

insert into public.services (id, name, duration_min, price_cents) values
  ('a0000000-0000-0000-0000-000000000001', 'Corte', 30, 5000);

insert into public.barbers (id, display_name, user_id) values
  ('b0000000-0000-0000-0000-000000000001', 'Barbeiro Um', tests.uid('barb1@t.dev')),
  ('b0000000-0000-0000-0000-000000000002', 'Barbeiro Dois', tests.uid('barb2@t.dev'));

insert into public.plans (id, name, price_cents, cancellation_rules) values
  ('c0000000-0000-0000-0000-000000000001', 'Clube', 9900, 'Cancele quando quiser.');

insert into public.appointments (id, client_id, barber_id, starts_at, ends_at, total_duration_min, total_price_cents) values
  ('d0000000-0000-0000-0000-000000000001', tests.uid('ana@t.dev'),
   'b0000000-0000-0000-0000-000000000001', tests.hora('10:00'), tests.hora('10:30'), 30, 5000),
  ('d0000000-0000-0000-0000-000000000002', tests.uid('bruno@t.dev'),
   'b0000000-0000-0000-0000-000000000002', tests.hora('10:00'), tests.hora('10:30'), 30, 5000);

insert into public.appointment_services (appointment_id, service_id, service_name, duration_min, price_cents) values
  ('d0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', 'Corte', 30, 5000),
  ('d0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000001', 'Corte', 30, 5000);

insert into public.subscriptions (id, client_id, plan_id, status, current_period_start) values
  ('e0000000-0000-0000-0000-000000000001', tests.uid('ana@t.dev'),
   'c0000000-0000-0000-0000-000000000001', 'pendente', current_date),
  ('e0000000-0000-0000-0000-000000000002', tests.uid('bruno@t.dev'),
   'c0000000-0000-0000-0000-000000000001', 'ativa', current_date);

insert into public.payments (client_id, subscription_id, asaas_payment_id, value_cents) values
  (tests.uid('ana@t.dev'), 'e0000000-0000-0000-0000-000000000001', 'pay_ana', 9900),
  (tests.uid('bruno@t.dev'), 'e0000000-0000-0000-0000-000000000002', 'pay_bruno', 9900);

insert into public.push_tokens (user_id, token, platform) values
  (tests.uid('ana@t.dev'), 'ExponentPushToken[ana]', 'android'),
  (tests.uid('bruno@t.dev'), 'ExponentPushToken[bruno]', 'ios');

insert into public.notification_log (user_id, kind) values
  (tests.uid('ana@t.dev'), 'confirmacao'),
  (tests.uid('bruno@t.dev'), 'confirmacao');

insert into public.webhook_events (id, event_type, payload) values ('evt_1', 'PAYMENT_CONFIRMED', '{}');

-- ---------- Estrutura ----------
select tests.ok(
  (select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity) = 0,
  'RLS esta ativo em todas as tabelas do schema public'
);
select tests.ok(
  (select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relkind = 'r' and c.relname <> 'webhook_events'
     and not exists (select 1 from pg_policies p where p.schemaname = 'public' and p.tablename = c.relname)) = 0,
  'toda tabela (menos webhook_events, que e so do servidor) tem politica explicita'
);
select tests.ok(
  (select count(*) from public.consents where user_id = tests.uid('ana@t.dev')) = 3
  and (select not marketing_opt_in from public.profiles where id = tests.uid('ana@t.dev')),
  'cadastro cria consentimentos e marketing comeca desligado'
);
select tests.ok(
  (select role from public.user_roles where user_id = tests.uid('ana@t.dev')) = 'cliente',
  'todo usuario novo nasce com papel cliente'
);

-- ---------- Como cliente (Ana) ----------
reset role;
select tests.entrar('ana@t.dev');

select tests.ok(tests.linhas('select 1 from public.profiles') = 1, 'cliente ve so o proprio perfil');
select tests.ok(tests.linhas('select 1 from public.appointments') = 1, 'cliente ve so os proprios agendamentos');
select tests.ok(tests.linhas('select 1 from public.appointment_services') = 1, 'cliente ve so os servicos dos proprios agendamentos');
select tests.ok(tests.linhas('select 1 from public.subscriptions') = 1, 'cliente ve so a propria assinatura');
select tests.ok(tests.linhas('select 1 from public.payments') = 1, 'cliente ve so os proprios pagamentos');
select tests.ok(tests.linhas('select 1 from public.consents') = 3, 'cliente ve so os proprios consentimentos');
select tests.ok(tests.linhas('select 1 from public.push_tokens') = 1, 'cliente ve so o proprio token de push');
select tests.ok(tests.linhas('select 1 from public.notification_log') = 1, 'cliente ve so as proprias notificacoes');
select tests.ok(tests.linhas('select 1 from public.user_roles') = 1, 'cliente ve so o proprio papel');
select tests.ok(
  tests.linhas($$select 1 from public.profiles where email = 'bruno@t.dev'$$) = 0,
  'cliente nao encontra outro cliente nem buscando pelo e-mail'
);

select tests.ok(
  tests.afetadas($$update public.profiles set full_name = 'Ana Maria' where id = (select auth.uid())$$) = 1,
  'cliente altera o proprio nome'
);
select tests.ok(
  tests.afetadas($$update public.profiles set full_name = 'Hackeado' where email = 'bruno@t.dev'$$) = 0,
  'cliente nao altera o perfil de outro'
);
select tests.falha(
  $$update public.profiles set asaas_customer_id = 'cus_x' where id = (select auth.uid())$$,
  'permission denied', 'cliente nao altera o codigo do Asaas no proprio perfil'
);
select tests.falha(
  $$update public.profiles set marketing_opt_in = true where id = (select auth.uid())$$,
  'permission denied', 'cliente nao altera o espelho de marketing direto (so via consentimento)'
);

select tests.ok(
  tests.afetadas($$update public.user_roles set role = 'admin' where user_id = (select auth.uid())$$) = 0,
  'cliente NAO consegue virar admin alterando o proprio papel'
);
select tests.falha(
  $$insert into public.user_roles (user_id, role) values (gen_random_uuid(), 'admin')$$,
  'row-level security', 'cliente nao cria papel'
);
select tests.ok(
  tests.afetadas($$delete from public.user_roles where user_id = (select auth.uid())$$) = 0,
  'cliente nao apaga o proprio papel'
);
select tests.falha(
  $$select public.admin_set_role((select auth.uid()), 'admin')$$,
  'SEM_PERMISSAO', 'cliente nao usa a funcao de trocar papel'
);
select tests.falha($$select public.admin_dashboard()$$, 'SEM_PERMISSAO', 'cliente nao acessa o painel do admin');

select tests.falha(
  $$insert into public.appointments (client_id, barber_id, starts_at, ends_at, total_duration_min, total_price_cents)
    values ((select auth.uid()), 'b0000000-0000-0000-0000-000000000001', now() + interval '5 days', now() + interval '5 days 30 minutes', 30, 0)$$,
  'permission denied', 'cliente nao grava agendamento direto na tabela (so pela funcao)'
);
select tests.falha(
  $$update public.appointments set total_price_cents = 0$$,
  'permission denied', 'cliente nao altera valor de agendamento'
);
select tests.falha(
  $$update public.subscriptions set status = 'ativa'$$,
  'permission denied', 'cliente NAO ativa a propria assinatura (so o webhook)'
);
select tests.falha(
  $$insert into public.subscriptions (client_id, plan_id, status) values ((select auth.uid()), 'c0000000-0000-0000-0000-000000000001', 'ativa')$$,
  'permission denied', 'cliente nao cria assinatura direto na tabela'
);
select tests.falha(
  $$update public.payments set status = 'confirmado'$$,
  'permission denied', 'cliente nao marca pagamento como confirmado'
);
select tests.falha($$select 1 from public.webhook_events$$, 'permission denied', 'cliente nao le eventos de webhook');
select tests.falha($$delete from public.consents$$, 'permission denied', 'cliente nao apaga historico de consentimento');
select tests.falha(
  $$insert into public.consents (user_id, kind, granted)
    values ('00000000-0000-0000-0000-000000000009', 'marketing', true)$$,
  'row-level security', 'cliente nao registra consentimento em nome de outro'
);
select tests.ok(
  tests.afetadas($$insert into public.consents (user_id, kind, granted) values ((select auth.uid()), 'marketing', true)$$) = 1,
  'cliente registra o proprio consentimento de marketing'
);
select tests.ok(
  (select marketing_opt_in from public.profiles where id = (select auth.uid())),
  'o perfil reflete o consentimento de marketing'
);
select tests.falha(
  $$insert into public.services (name, duration_min, price_cents) values ('Gratis', 30, 0)$$,
  'row-level security', 'cliente nao cria servico'
);
select tests.ok(
  tests.afetadas($$update public.shop_settings set min_cancel_notice_min = 0$$) = 0,
  'cliente nao altera as configuracoes da barbearia'
);
select tests.falha(
  $$insert into public.push_tokens (user_id, token, platform) values ('00000000-0000-0000-0000-000000000009', 'x', 'ios')$$,
  'row-level security', 'cliente nao registra token de push em nome de outro'
);
select tests.falha($$select public.enfileirar_lembretes()$$, 'permission denied', 'cliente nao executa funcao interna de lembretes');
select tests.falha(
  $$select public.preparar_exclusao_conta((select auth.uid()))$$,
  'permission denied', 'cliente nao executa funcao interna de exclusao de conta'
);
select tests.falha(
  $$select public._enfileirar_notificacao((select auth.uid()), 'marketing', null, '{}')$$,
  'permission denied', 'cliente nao enfileira notificacao direto'
);

-- ---------- Como barbeiro ----------
reset role;
select tests.entrar('barb1@t.dev');

select tests.ok(tests.linhas('select 1 from public.appointments') = 1, 'barbeiro ve so a propria agenda');
select tests.ok(tests.linhas('select 1 from public.profiles') = 2, 'barbeiro ve o proprio perfil e o dos clientes da sua agenda');
select tests.ok(tests.linhas('select 1 from public.payments') = 0, 'barbeiro nao ve pagamentos');
select tests.ok(tests.linhas('select 1 from public.subscriptions') = 0, 'barbeiro nao ve assinaturas');
select tests.ok(
  tests.afetadas($$insert into public.time_off (barber_id, starts_at, ends_at, reason)
    values ('b0000000-0000-0000-0000-000000000001', now() + interval '2 days', now() + interval '2 days 1 hour', 'Almoco')$$) = 1,
  'barbeiro bloqueia horario na propria agenda'
);
select tests.falha(
  $$insert into public.time_off (barber_id, starts_at, ends_at)
    values ('b0000000-0000-0000-0000-000000000002', now() + interval '2 days', now() + interval '2 days 1 hour')$$,
  'row-level security', 'barbeiro nao bloqueia a agenda de outro barbeiro'
);
select tests.falha(
  $$insert into public.time_off (barber_id, starts_at, ends_at) values (null, now(), now() + interval '1 day')$$,
  'row-level security', 'barbeiro nao cria feriado da barbearia toda'
);
select tests.falha($$select public.admin_dashboard()$$, 'SEM_PERMISSAO', 'barbeiro nao acessa o painel do admin');

-- ---------- Como admin ----------
reset role;
select tests.entrar('admin@t.dev');

select tests.ok(tests.linhas('select 1 from public.appointments') = 2, 'admin ve todos os agendamentos');
select tests.ok(tests.linhas('select 1 from public.profiles') = 5, 'admin ve todos os perfis');
select tests.ok(tests.linhas('select 1 from public.payments') = 2, 'admin ve todos os pagamentos');
select tests.ok(
  tests.afetadas($$insert into public.services (name, duration_min, price_cents) values ('Barba', 20, 3000)$$) = 1,
  'admin cria servico'
);
select tests.falha(
  $$update public.subscriptions set status = 'ativa'$$,
  'permission denied', 'nem o admin ativa assinatura pelo app (so o webhook)'
);
select tests.falha($$select 1 from public.webhook_events$$, 'permission denied', 'nem o admin le eventos de webhook pelo app');

-- ---------- Sem login (anon) ----------
reset role;
select set_config('request.jwt.claim.sub', '', true);
set local role anon;

-- Serviços ativos são públicos (vitrine); o resto continua fechado.
select tests.ok(
  -- 2 = "Corte" (início do arquivo) + "Barba" (criado pelo admin mais acima).
  (select count(*) from public.services) = 2,
  'visitante sem login le os servicos ativos'
);
select tests.falha(
  $$insert into public.services (name, duration_min, price_cents) values ('X', 10, 100)$$,
  'permission denied', 'visitante sem login nao cria servico'
);
select tests.falha($$select 1 from public.profiles$$, 'permission denied', 'visitante sem login nao le perfis');
select tests.falha(
  $$select * from public.get_available_slots(array['a0000000-0000-0000-0000-000000000001']::uuid[], current_date)$$,
  'permission denied', 'visitante sem login nao consulta horarios'
);

reset role;
rollback;
