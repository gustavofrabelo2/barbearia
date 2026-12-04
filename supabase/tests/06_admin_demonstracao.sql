-- =====================================================================
-- Admin de demonstração (demo do portfólio) e restauração diária.
-- =====================================================================
begin;

create temp table ids (nome text primary key, id uuid) on commit drop;
grant all on ids to authenticated;

insert into ids values ('admin', tests.criar_usuario('admin@t.dev', 'Admin Real'));
insert into ids values ('cliente', tests.criar_usuario('cli@t.dev', 'Cliente Real'));
insert into ids values ('visita', tests.criar_usuario('visita@t.dev', 'Visitante'));
update public.user_roles set role = 'admin' where user_id = (select id from ids where nome = 'admin');
update public.profiles set email = 'admin@t.dev' where id = (select id from ids where nome = 'admin');
update public.profiles set email = 'cli@t.dev' where id = (select id from ids where nome = 'cliente');
-- Conta de visitante: anônima e sem e-mail (como o Supabase cria).
update auth.users set is_anonymous = true, email = null where id = (select id from ids where nome = 'visita');
update public.profiles set email = null where id = (select id from ids where nome = 'visita');

-- "Loga" como alguém da tabela ids.
create or replace function pg_temp.entrar_como(p_nome text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', (select id from ids where nome = p_nome)::text, true);
  perform set_config('role', 'authenticated', true);
end;
$$;

-- ---------- Modo demonstração DESLIGADO (padrão de barbearia real) ----------
select pg_temp.entrar_como('visita');
select tests.falha($$select public.entrar_como_admin_demo()$$, 'SEM_PERMISSAO',
  'com demo_mode desligado ninguem vira admin de demonstracao');
reset role;

-- ---------- Liga a demo e monta a vitrine ----------
update public.shop_settings set demo_mode = true;
select public.restaurar_demo();
select tests.ok((select count(*) from public.services where active) = 5, 'restaurar_demo monta os 5 servicos da vitrine');

-- Um agendamento de cliente real e um de visitante (antes de existir admin demo).
insert into public.appointments (id, client_id, guest_name, created_by, barber_id, starts_at, ends_at, total_duration_min, total_price_cents) values
  -- cliente real (valor alto para ficar óbvio se vazar no painel do admin demo)
  ('d0000000-0000-0000-0000-0000000000a1', (select id from ids where nome = 'cliente'), null, null,
   '30000000-0000-0000-0000-000000000001', now() + interval '2 days', now() + interval '2 days 30 minutes', 30, 999900),
  -- visitante
  ('d0000000-0000-0000-0000-0000000000a2', (select id from ids where nome = 'visita'), null, null,
   '30000000-0000-0000-0000-000000000002', now() + interval '2 days', now() + interval '2 days 30 minutes', 30, 4500),
  -- encaixe com nome de pessoa real, feito pelo admin real
  ('d0000000-0000-0000-0000-0000000000a3', null, 'Fulano de Verdade', (select id from ids where nome = 'admin'),
   '30000000-0000-0000-0000-000000000001', now() + interval '3 days', now() + interval '3 days 30 minutes', 30, 4500),
  -- encaixe sem autor (ex.: quem criou teve a conta apagada): tratado como real
  ('d0000000-0000-0000-0000-0000000000a5', null, 'Autor apagado', null,
   '30000000-0000-0000-0000-000000000003', now() + interval '3 days', now() + interval '3 days 30 minutes', 30, 4500),
  -- encaixe feito por visitante
  ('d0000000-0000-0000-0000-0000000000a4', null, 'Teste do recrutador', (select id from ids where nome = 'visita'),
   '30000000-0000-0000-0000-000000000002', now() + interval '3 days', now() + interval '3 days 30 minutes', 30, 4500);

select pg_temp.entrar_como('cliente');
select tests.falha($$select public.entrar_como_admin_demo()$$, 'SEM_PERMISSAO',
  'conta real (nao visitante) nao vira admin de demonstracao');
reset role;

select pg_temp.entrar_como('visita');
select public.entrar_como_admin_demo();
select tests.ok(public.is_admin() and not public.is_admin_real(), 'visitante vira admin de demonstracao (nao admin real)');

-- O que ele pode fazer
select tests.ok(
  tests.afetadas($$update public.services set price_cents = 0 where id = '20000000-0000-0000-0000-000000000001'$$) = 1,
  'admin demo altera preco de servico'
);
select tests.ok(
  tests.afetadas($$insert into public.time_off (starts_at, ends_at, reason) values (now(), now() + interval '1 day', 'teste')$$) = 1,
  'admin demo marca folga'
);
select tests.ok(
  tests.afetadas($$update public.shop_settings set shop_name = 'Pichado'$$) = 1,
  'admin demo altera os ajustes'
);
select tests.ok(public.admin_dashboard() is not null, 'admin demo ve o painel');

-- O que ele NÃO pode fazer
select tests.falha($$update public.shop_settings set demo_mode = false$$, 'row-level security',
  'admin demo nao desliga o modo demonstracao');
select tests.falha(
  format('select public.admin_set_role(%L, %L)', (select id from ids where nome = 'admin'), 'cliente'),
  'SEM_PERMISSAO', 'admin demo nao tira o admin real'
);
select tests.falha(
  format('select public.admin_set_role(%L, %L)', (select id from ids where nome = 'visita'), 'admin'),
  'SEM_PERMISSAO', 'admin demo nao vira admin real'
);
select tests.ok(
  tests.afetadas($$update public.user_roles set role = 'admin'$$) = 0,
  'admin demo nao altera papeis direto na tabela'
);
select tests.ok(
  tests.linhas('select 1 from public.profiles where email is not null') = 0,
  'admin demo nao ve nome, telefone nem e-mail de contas reais'
);
select tests.ok(
  tests.linhas('select 1 from public.user_roles') = 1,
  'admin demo so ve o proprio papel'
);
select tests.falha($$select public.admin_link_barber('30000000-0000-0000-0000-000000000001', null)$$,
  'SEM_PERMISSAO', 'admin demo nao vincula contas a barbeiros');
select tests.falha($$select public.restaurar_demo()$$, 'permission denied',
  'admin demo nao chama a restauracao');

-- Agendamentos de clientes reais ficam fora do alcance do admin demo.
select tests.ok(
  tests.linhas('select 1 from public.appointments') = 2,
  'admin demo so ve agendamentos de visitantes (nao de clientes reais)'
);
select tests.ok(
  tests.linhas($$select 1 from public.appointments where guest_name = 'Fulano de Verdade'$$) = 0,
  'admin demo nao ve encaixe com nome real feito pelo admin real'
);
select tests.ok(
  tests.linhas($$select 1 from public.appointments where guest_name = 'Autor apagado'$$) = 0,
  'na duvida (encaixe sem autor), o admin demo nao ve'
);
select tests.ok(
  (public.admin_dashboard() ->> 'faturamento_mes_cents')::bigint < 999900,
  'painel do admin demo nao soma valores de clientes reais'
);
select tests.falha($$select public.cancel_appointment('d0000000-0000-0000-0000-0000000000a1')$$,
  'SEM_PERMISSAO', 'admin demo nao cancela agendamento de cliente real');
select tests.ok(
  tests.roda($$select public.cancel_appointment('d0000000-0000-0000-0000-0000000000a2')$$),
  'admin demo cancela agendamento de visitante'
);

-- Barbeiros: não liga nem desliga contas.
select tests.falha(
  format('update public.barbers set user_id = %L where id = %L',
    (select id from ids where nome = 'admin'), '30000000-0000-0000-0000-000000000002'),
  'SEM_PERMISSAO', 'admin demo nao liga conta a barbeiro direto na tabela'
);
select tests.ok(
  tests.afetadas($$update public.barbers set bio = 'Editado na demo' where id = '30000000-0000-0000-0000-000000000002'$$) = 1,
  'admin demo edita a apresentacao do barbeiro'
);
reset role;

-- ---------- Restauração diária ----------
select public.restaurar_demo();
select tests.ok(
  (select price_cents from public.services where id = '20000000-0000-0000-0000-000000000001') = 4500,
  'restauracao devolve o preco original'
);
select tests.ok((select count(*) from public.time_off) = 0, 'restauracao apaga as folgas');
select tests.ok(
  (select shop_name from public.shop_settings) = 'Navalha & Co. Barbearia',
  'restauracao devolve o nome da barbearia'
);

-- ---------- Desligando a demo, o visitante perde o acesso ----------
update public.shop_settings set demo_mode = false;
select pg_temp.entrar_como('visita');
select tests.ok(not public.is_admin(), 'com demo_mode desligado o admin demo perde o acesso');
reset role;

update public.services set price_cents = 1 where id = '20000000-0000-0000-0000-000000000001';
select public.restaurar_demo();
select tests.ok(
  (select price_cents from public.services where id = '20000000-0000-0000-0000-000000000001') = 1,
  'com demo_mode desligado a restauracao nao mexe em nada (barbearia real)'
);

rollback;
