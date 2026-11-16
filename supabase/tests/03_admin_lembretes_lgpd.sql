-- =====================================================================
-- Teste de lembretes, funções do admin, marketing com consentimento e LGPD
-- (exportação de dados e exclusão de conta).
-- =====================================================================
begin;

select tests.criar_usuario('cli1@t.dev', 'Cliente Um');
select tests.criar_usuario('cli2@t.dev', 'Cliente Dois');
select tests.criar_usuario('admin@t.dev', 'Admin');
update public.user_roles set role = 'admin' where user_id = tests.uid('admin@t.dev');
update public.shop_settings set reminder_hours = '{24,2}';

insert into public.services (id, name, duration_min, price_cents) values
  ('a0000000-0000-0000-0000-000000000001', 'Corte', 30, 5000);
insert into public.barbers (id, display_name) values
  ('b0000000-0000-0000-0000-000000000001', 'B1'),
  ('b0000000-0000-0000-0000-000000000002', 'B2'),
  ('b0000000-0000-0000-0000-000000000003', 'B3');

-- =====================================================================
-- Lembretes
-- =====================================================================
insert into public.appointments (id, client_id, barber_id, starts_at, ends_at, total_duration_min, total_price_cents, created_at) values
  -- A: começa em 90 min, marcado há 3 dias -> lembrete de 2h (o de 24h já passou; manda só um)
  ('d0000000-0000-0000-0000-00000000000a', tests.uid('cli1@t.dev'), 'b0000000-0000-0000-0000-000000000001',
   now() + interval '90 minutes', now() + interval '120 minutes', 30, 5000, now() - interval '3 days'),
  -- B: começa em 20h, marcado há 2 dias -> lembrete de 24h
  ('d0000000-0000-0000-0000-00000000000b', tests.uid('cli1@t.dev'), 'b0000000-0000-0000-0000-000000000002',
   now() + interval '20 hours', now() + interval '20 hours 30 minutes', 30, 5000, now() - interval '2 days'),
  -- C: começa em 20h, mas foi marcado há 1h -> NÃO recebe o lembrete de 24h
  ('d0000000-0000-0000-0000-00000000000c', tests.uid('cli2@t.dev'), 'b0000000-0000-0000-0000-000000000003',
   now() + interval '20 hours', now() + interval '20 hours 30 minutes', 30, 5000, now() - interval '1 hour'),
  -- D: começa em 5 dias -> ainda não é hora
  ('d0000000-0000-0000-0000-00000000000d', tests.uid('cli2@t.dev'), 'b0000000-0000-0000-0000-000000000001',
   now() + interval '5 days', now() + interval '5 days 30 minutes', 30, 5000, now() - interval '1 day');

select tests.ok(public.enfileirar_lembretes() = 2, 'enfileira 2 lembretes (A e B); C e D ficam de fora');
select tests.ok(
  (select data ->> 'horas' from public.notification_log
   where appointment_id = 'd0000000-0000-0000-0000-00000000000a' and kind = 'lembrete') = '2',
  'agendamento proximo recebe so o lembrete de 2h (nao os dois de uma vez)'
);
select tests.ok(
  (select data ->> 'horas' from public.notification_log
   where appointment_id = 'd0000000-0000-0000-0000-00000000000b' and kind = 'lembrete') = '24',
  'agendamento de amanha recebe o lembrete de 24h'
);
select tests.ok(public.enfileirar_lembretes() = 0, 'rodar de novo nao duplica lembretes');

update public.profiles set notif_reminders = false where id = tests.uid('cli2@t.dev');
update public.appointments set starts_at = now() + interval '1 hour', ends_at = now() + interval '90 minutes',
  created_at = now() - interval '3 days'
where id = 'd0000000-0000-0000-0000-00000000000d';
select tests.ok(public.enfileirar_lembretes() = 0, 'cliente que desligou lembretes nao recebe');

update public.appointments set status = 'cancelado' where id = 'd0000000-0000-0000-0000-00000000000b';
update public.appointments set reminders_sent = '{}' where id = 'd0000000-0000-0000-0000-00000000000b';
select tests.ok(public.enfileirar_lembretes() = 0, 'agendamento cancelado nao recebe lembrete');

-- =====================================================================
-- Funções do admin
-- =====================================================================
reset role;
select tests.entrar('admin@t.dev');

select tests.ok(
  (select public.admin_dashboard() ?& array[
     'agendamentos_hoje', 'faturamento_mes_cents', 'assinantes_ativos',
     'assinantes_inadimplentes', 'taxa_faltas']),
  'painel do admin devolve todos os indicadores'
);

select tests.roda(format($$select public.admin_link_barber('b0000000-0000-0000-0000-000000000001', %L)$$, tests.uid('cli2@t.dev')));
select tests.ok(
  (select role from public.user_roles where user_id = tests.uid('cli2@t.dev')) = 'barbeiro',
  'vincular usuario a um barbeiro promove para o papel barbeiro'
);
select tests.falha(
  format($$select public.admin_link_barber('b0000000-0000-0000-0000-000000000002', %L)$$, tests.uid('cli2@t.dev')),
  'USUARIO_JA_VINCULADO', 'um usuario nao pode ser dois barbeiros'
);
select tests.roda($$select public.admin_link_barber('b0000000-0000-0000-0000-000000000001', null)$$);
select tests.ok(
  (select role from public.user_roles where user_id = tests.uid('cli2@t.dev')) = 'cliente',
  'desvincular devolve o papel cliente'
);

select tests.roda(format($$select public.admin_link_barber('b0000000-0000-0000-0000-000000000001', %L)$$, tests.uid('cli2@t.dev')));
select tests.roda(format($$select public.admin_set_role(%L, 'cliente')$$, tests.uid('cli2@t.dev')));
select tests.ok(
  (select user_id is null from public.barbers where id = 'b0000000-0000-0000-0000-000000000001'),
  'rebaixar um barbeiro para cliente desfaz o vinculo com o cadastro de barbeiro'
);

select tests.falha(
  format($$select public.admin_set_role(%L, 'cliente')$$, tests.uid('admin@t.dev')),
  'ULTIMO_ADMIN', 'o unico admin nao consegue se rebaixar (a barbearia nunca fica sem admin)'
);
select tests.roda(format($$select public.admin_set_role(%L, 'admin')$$, tests.uid('cli2@t.dev')));
select tests.roda(format($$select public.admin_set_role(%L, 'cliente')$$, tests.uid('cli2@t.dev')));
select tests.ok(
  (select role from public.user_roles where user_id = tests.uid('cli2@t.dev')) = 'cliente',
  'admin promove e rebaixa outro usuario'
);

-- ---------- Marketing: só para quem consentiu ----------
reset role;
insert into public.consents (user_id, kind, granted) values (tests.uid('cli1@t.dev'), 'marketing', true);
select tests.entrar('admin@t.dev');

select tests.ok(
  public.admin_enfileirar_marketing('Promocao', 'Corte com desconto nesta semana') = 1,
  'push de marketing vai so para quem consentiu (1 de 3 usuarios)'
);
select tests.ok(
  tests.linhas(format($$select 1 from public.notification_log where kind = 'marketing' and user_id <> %L$$,
    tests.uid('cli1@t.dev'))) = 0,
  'quem nao consentiu nao entra na fila de marketing'
);
select tests.falha(
  $$select public.admin_enfileirar_marketing('', 'x')$$,
  'MENSAGEM_OBRIGATORIA', 'marketing exige titulo e texto'
);

-- Retirar o consentimento vale na hora
reset role;
insert into public.consents (user_id, kind, granted) values (tests.uid('cli1@t.dev'), 'marketing', false);
select tests.entrar('admin@t.dev');
select tests.ok(
  public.admin_enfileirar_marketing('Outra', 'Mensagem') = 0,
  'quem retirou o consentimento deixa de receber marketing'
);

-- =====================================================================
-- LGPD: exportar dados
-- =====================================================================
reset role;
select tests.entrar('cli1@t.dev');

select tests.ok(
  (select public.export_my_data() -> 'perfil' ->> 'email') = 'cli1@t.dev',
  'exportacao traz o perfil do proprio usuario'
);
select tests.ok(
  (select jsonb_array_length(public.export_my_data() -> 'agendamentos')) = 2,
  'exportacao traz so os agendamentos do proprio usuario (2 de 4)'
);
select tests.ok(
  (select jsonb_array_length(public.export_my_data() -> 'consentimentos')) = 5,
  'exportacao traz o historico completo de consentimentos'
);

-- =====================================================================
-- LGPD: exclusão de conta (o que a Edge Function delete-account faz no banco)
-- =====================================================================
reset role;
insert into public.plans (id, name, price_cents, cancellation_rules) values
  ('c0000000-0000-0000-0000-000000000001', 'Clube', 9900, 'Cancele quando quiser.');
insert into public.subscriptions (id, client_id, plan_id, status) values
  ('e0000000-0000-0000-0000-000000000001', tests.uid('cli1@t.dev'), 'c0000000-0000-0000-0000-000000000001', 'cancelada');
insert into public.payments (client_id, subscription_id, asaas_payment_id, value_cents, status) values
  (tests.uid('cli1@t.dev'), 'e0000000-0000-0000-0000-000000000001', 'pay_1', 9900, 'confirmado');
update public.appointments set notes = 'Cliente pediu para ligar no 11 99999-0000'
where id = 'd0000000-0000-0000-0000-00000000000a';

select public.preparar_exclusao_conta(tests.uid('cli1@t.dev'));
delete from auth.users where email = 'cli1@t.dev';

select tests.ok(
  not exists (select 1 from public.profiles where email = 'cli1@t.dev'),
  'perfil (nome, telefone, e-mail) e apagado'
);
select tests.ok(
  not exists (select 1 from public.consents c left join auth.users u on u.id = c.user_id where u.id is null)
  and not exists (select 1 from public.notification_log n left join auth.users u on u.id = n.user_id where u.id is null),
  'consentimentos e notificacoes do usuario sao apagados'
);
select tests.ok(
  (select count(*) from public.appointments
   where id in ('d0000000-0000-0000-0000-00000000000a', 'd0000000-0000-0000-0000-00000000000b')
     and client_id is null and notes = '') = 2,
  'historico de agendamentos fica, mas sem ligacao com a pessoa e sem observacoes'
);
select tests.ok(
  (select status from public.appointments where id = 'd0000000-0000-0000-0000-00000000000a') = 'cancelado',
  'agendamentos futuros da conta excluida sao cancelados (libera o horario)'
);
select tests.ok(
  (select count(*) from public.payments where asaas_payment_id = 'pay_1' and client_id is null and value_cents = 9900) = 1,
  'pagamento fica para o financeiro da barbearia, anonimo'
);
select tests.ok(
  (select count(*) from public.subscriptions where id = 'e0000000-0000-0000-0000-000000000001' and client_id is null) = 1,
  'assinatura antiga fica anonima'
);

rollback;
