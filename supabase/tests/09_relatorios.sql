-- =====================================================================
-- Relatórios do admin (D4): contas, por barbeiro, privacidade do admin demo.
-- =====================================================================
begin;

create temp table ids (nome text primary key, id uuid) on commit drop;
grant all on ids to authenticated;

insert into ids values ('admin', tests.criar_usuario('admin9@t.dev', 'Admin Real'));
insert into ids values ('cliente', tests.criar_usuario('cli9@t.dev', 'Cliente Real'));
insert into ids values ('visita', tests.criar_usuario('visita9@t.dev', 'Visitante'));
update public.user_roles set role = 'admin' where user_id = (select id from ids where nome = 'admin');
update auth.users set is_anonymous = true, email = null where id = (select id from ids where nome = 'visita');
update public.profiles set email = null where id = (select id from ids where nome = 'visita');

create or replace function pg_temp.entrar_como(p_nome text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', (select id from ids where nome = p_nome)::text, true);
  perform set_config('role', 'authenticated', true);
end;
$$;

-- Agendamento de ontem gravado direto (sem as regras de horário, que não deixam agendar no passado).
create or replace function pg_temp.ontem(
  p_cliente text, p_hora text, p_barbeiro uuid, p_status public.appointment_status, p_preco integer
) returns void language plpgsql as $$
declare
  v_id uuid;
begin
  insert into public.appointments (client_id, barber_id, starts_at, ends_at, status,
    total_duration_min, total_price_cents, created_by)
  values ((select id from ids where nome = p_cliente), p_barbeiro, tests.hora(p_hora, -1),
    tests.hora(p_hora, -1) + interval '30 minutes', p_status, 30, p_preco,
    (select id from ids where nome = p_cliente))
  returning id into v_id;
  insert into public.appointment_services (appointment_id, service_id, service_name, duration_min, price_cents)
  values (v_id, '20000000-0000-0000-0000-000000000001', 'Corte', 30, p_preco);
end;
$$;

update public.shop_settings set demo_mode = true;
select public.restaurar_demo();

select pg_temp.ontem('cliente', '10:00', '30000000-0000-0000-0000-000000000001', 'concluido', 4500);
select pg_temp.ontem('cliente', '11:00', '30000000-0000-0000-0000-000000000001', 'concluido', 3000);
select pg_temp.ontem('cliente', '10:00', '30000000-0000-0000-0000-000000000002', 'falta', 4500);
select pg_temp.ontem('cliente', '15:00', '30000000-0000-0000-0000-000000000002', 'cancelado', 4500);
select pg_temp.ontem('visita', '14:00', '30000000-0000-0000-0000-000000000003', 'concluido', 2000);

-- ---------- Admin real: vê tudo ----------
select pg_temp.entrar_como('admin');
create temp table r as select public.admin_relatorio(tests.dia(-1), tests.dia(0)) as j;
select tests.ok((select (j->>'concluidos')::int from r) = 3, 'admin real conta 3 concluidos');
select tests.ok((select (j->>'faltas')::int from r) = 1, 'admin real conta 1 falta');
select tests.ok((select (j->>'cancelados')::int from r) = 1, 'admin real conta 1 cancelado');
select tests.ok((select (j->>'faturamento_cents')::int from r) = 9500, 'faturamento soma so os concluidos');
select tests.ok((select (j->>'comparecimento')::numeric from r) = 75.0, 'comparecimento = 3 de 4 (75%)');
select tests.ok((select j->'por_barbeiro'->0->>'nome' from r) = 'Rafael', 'Rafael lidera o faturamento');
select tests.ok((select (j->'por_barbeiro'->0->>'faturamento_cents')::int from r) = 7500, 'Rafael faturou R$ 75');
select tests.ok((select (j->'por_servico'->0->>'quantidade')::int from r) = 3, 'corte feito 3 vezes');
select tests.falha($$select public.admin_relatorio(tests.dia(-400), tests.dia(0))$$, 'PERIODO_INVALIDO',
  'periodo maior que um ano e recusado');
reset role;

-- ---------- Admin de demonstração: só o que é de visitante ----------
select pg_temp.entrar_como('visita');
select public.entrar_como_admin_demo();
select tests.ok(
  (public.admin_relatorio(tests.dia(-1), tests.dia(0))->>'concluidos')::int = 1,
  'admin demo so ve o atendimento de visitante'
);
select tests.ok(
  (public.admin_relatorio(tests.dia(-1), tests.dia(0))->>'faturamento_cents')::int = 2000,
  'admin demo nao ve faturamento de clientes reais'
);
reset role;

-- ---------- Cliente comum: sem acesso ----------
select pg_temp.entrar_como('cliente');
select tests.falha($$select public.admin_relatorio(tests.dia(-1), tests.dia(0))$$, 'SEM_PERMISSAO',
  'cliente nao ve relatorio');
reset role;

rollback;
