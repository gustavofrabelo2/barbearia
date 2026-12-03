-- =====================================================================
-- Área do admin: salvar barbeiro (dados + serviços + expediente de uma vez).
-- =====================================================================
begin;

select tests.criar_usuario('cli@t.dev', 'Cliente');
select tests.criar_usuario('admin@t.dev', 'Admin');
update public.user_roles set role = 'admin' where user_id = tests.uid('admin@t.dev');

insert into public.services (id, name, duration_min, price_cents) values
  ('a0000000-0000-0000-0000-000000000001', 'Corte', 30, 5000),
  ('a0000000-0000-0000-0000-000000000002', 'Barba', 20, 3000);

-- Tabela auxiliar para guardar o id do barbeiro criado (criada antes de "logar").
create temp table ids (nome text primary key, id uuid) on commit drop;
grant all on ids to authenticated;

-- ---------- Cliente comum ----------
select tests.entrar('cli@t.dev');
select tests.falha(
  $$select public.admin_salvar_barbeiro(null, 'Intruso', '', true, '{}', '[]')$$,
  'SEM_PERMISSAO', 'cliente nao cadastra barbeiro'
);
reset role;

-- ---------- Admin ----------
select tests.entrar('admin@t.dev');

insert into ids
select 'novo', public.admin_salvar_barbeiro(
  null, '  Rafael  ', 'Degradê', true,
  array['a0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000002']::uuid[],
  '[{"dia": 2, "inicio": "09:00", "fim": "12:00"},
    {"dia": 2, "inicio": "13:00", "fim": "19:00"},
    {"dia": 3, "inicio": "09:00", "fim": "18:00"}]'
);

select tests.ok(
  (select display_name from public.barbers where id = (select id from ids where nome = 'novo')) = 'Rafael',
  'admin cria barbeiro (nome sem espacos sobrando)'
);
select tests.ok(
  (select count(*) from public.barber_services where barber_id = (select id from ids where nome = 'novo')) = 2,
  'barbeiro novo ja sai com os 2 servicos'
);
select tests.ok(
  (select count(*) from public.working_hours where barber_id = (select id from ids where nome = 'novo')) = 3,
  'barbeiro novo ja sai com o expediente (manha e tarde na terca + quarta)'
);

-- Editar: troca serviços e expediente inteiros.
select public.admin_salvar_barbeiro(
  (select id from ids where nome = 'novo'), 'Rafael', '', false,
  array['a0000000-0000-0000-0000-000000000001']::uuid[],
  '[{"dia": 5, "inicio": "10:00", "fim": "16:00"}]'
);
select tests.ok(
  (select count(*) from public.barber_services where barber_id = (select id from ids where nome = 'novo')) = 1
  and (select count(*) from public.working_hours where barber_id = (select id from ids where nome = 'novo')) = 1
  and (select not active from public.barbers where id = (select id from ids where nome = 'novo')),
  'editar troca a lista de servicos, o expediente e desativa'
);

select tests.falha(
  $$select public.admin_salvar_barbeiro(null, '   ', '', true, '{}', '[]')$$,
  'NOME_OBRIGATORIO', 'nome em branco e recusado'
);
select tests.falha(
  $$select public.admin_salvar_barbeiro('00000000-0000-0000-0000-000000000000', 'X', '', true, '{}', '[]')$$,
  'BARBEIRO_INVALIDO', 'editar barbeiro inexistente e recusado'
);
select tests.falha(
  $$select public.admin_salvar_barbeiro(null, 'X', '', true, '{}', '[{"dia": 2, "inicio": "18:00", "fim": "09:00"}]')$$,
  'EXPEDIENTE_INVALIDO', 'expediente com fim antes do inicio e recusado'
);
select tests.falha(
  $$select public.admin_salvar_barbeiro(null, 'X', '', true, '{}', '[{"dia": 9, "inicio": "09:00", "fim": "12:00"}]')$$,
  'EXPEDIENTE_INVALIDO', 'dia da semana fora de 0-6 e recusado'
);
select tests.falha(
  $$select public.admin_salvar_barbeiro(null, 'X', '', true, '{}', '[{"dia": 2, "inicio": "25:00", "fim": "26:00"}]')$$,
  'EXPEDIENTE_INVALIDO', 'hora invalida e recusada'
);
select tests.falha(
  $$select public.admin_salvar_barbeiro(null, 'X', '', true, '{}',
    '[{"dia": 2, "inicio": "09:00", "fim": "13:00"}, {"dia": 2, "inicio": "12:00", "fim": "18:00"}]')$$,
  'EXPEDIENTE_SOBREPOSTO', 'intervalos sobrepostos no mesmo dia sao recusados'
);

-- Falha no meio não deixa nada pela metade.
select tests.falha(
  $$select public.admin_salvar_barbeiro((select id from ids where nome = 'novo'), 'Rafael', '', true, '{}',
    '[{"dia": 2, "inicio": "09:00", "fim": "13:00"}, {"dia": 2, "inicio": "12:00", "fim": "18:00"}]')$$,
  'EXPEDIENTE_SOBREPOSTO', 'edicao com expediente sobreposto e recusada'
);
select tests.ok(
  (select count(*) from public.barber_services where barber_id = (select id from ids where nome = 'novo')) = 1
  and (select count(*) from public.working_hours where barber_id = (select id from ids where nome = 'novo')) = 1,
  'edicao recusada nao apaga servicos nem expediente antigos'
);
select tests.ok(
  (select count(*) from public.barbers where display_name = 'X') = 0,
  'cadastro recusado nao deixa barbeiro criado pela metade'
);

reset role;
rollback;
