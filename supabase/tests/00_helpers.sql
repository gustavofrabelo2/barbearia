-- =====================================================================
-- Funções de apoio aos testes (schema "tests").
-- Só existem no banco de teste; nunca vão para produção.
-- =====================================================================

create schema if not exists tests;
grant usage on schema tests to anon, authenticated, service_role;

-- Cria um usuário como o Supabase Auth faria (dispara o gatilho de perfil/papel).
create or replace function tests.criar_usuario(p_email text, p_nome text default 'Teste')
returns uuid
language plpgsql security definer
as $$
declare
  v_id uuid;
begin
  insert into auth.users (email, raw_user_meta_data)
  values (p_email, jsonb_build_object('full_name', p_nome, 'accepted_terms', 'true'))
  returning id into v_id;
  return v_id;
end;
$$;

create or replace function tests.uid(p_email text)
returns uuid
language sql stable security definer
as $$
  select id from auth.users where email = p_email;
$$;

-- "Loga" como o usuário: a partir daqui valem as regras de RLS dele.
-- Use sempre depois de "reset role".
create or replace function tests.entrar(p_email text)
returns void
language plpgsql
as $$
begin
  perform set_config('request.jwt.claim.sub', tests.uid(p_email)::text, true);
  perform set_config('role', 'authenticated', true);
end;
$$;

-- Dia de teste: hoje + n dias, no fuso da barbearia.
create or replace function tests.dia(p_dias integer default 3)
returns date
language sql stable
as $$
  select (now() at time zone 'America/Sao_Paulo')::date + p_dias;
$$;

-- Horário (ex.: '10:00') no dia de teste, no fuso da barbearia.
create or replace function tests.hora(p_hora text, p_dias integer default 3)
returns timestamptz
language sql stable
as $$
  select (tests.dia(p_dias) + p_hora::time) at time zone 'America/Sao_Paulo';
$$;

create or replace function tests.ok(p_condicao boolean, p_descricao text)
returns void
language plpgsql
as $$
begin
  if p_condicao is not true then
    raise exception 'FALHOU: %', p_descricao;
  end if;
  raise notice 'ok - %', p_descricao;
end;
$$;

-- Confere que o comando dá erro contendo o texto esperado.
create or replace function tests.falha(p_sql text, p_esperado text, p_descricao text)
returns void
language plpgsql
as $$
declare
  v_erro text;
begin
  begin
    execute p_sql;
  exception
    when others then
      v_erro := sqlerrm;
  end;
  if v_erro is null then
    raise exception 'FALHOU: % (deveria ter dado erro)', p_descricao;
  end if;
  if position(p_esperado in v_erro) = 0 then
    raise exception 'FALHOU: % (erro inesperado: %)', p_descricao, v_erro;
  end if;
  raise notice 'ok - %', p_descricao;
end;
$$;

-- Executa um comando e devolve true (para ações cujo resultado é conferido depois).
create or replace function tests.roda(p_sql text)
returns boolean
language plpgsql
as $$
begin
  execute p_sql;
  return true;
end;
$$;

-- Valor a pagar / barbeiro de um agendamento recém-criado.
-- (Funções "volatile" enxergam o que acabou de ser gravado no mesmo comando.)
create or replace function tests.preco(p_id uuid)
returns integer
language plpgsql security definer
as $$
declare
  v integer;
begin
  select total_price_cents into v from public.appointments where id = p_id;
  return v;
end;
$$;

create or replace function tests.barbeiro_de(p_id uuid)
returns uuid
language plpgsql security definer
as $$
declare
  v uuid;
begin
  select barber_id into v from public.appointments where id = p_id;
  return v;
end;
$$;

-- Quantas linhas a consulta devolve.
create or replace function tests.linhas(p_sql text)
returns bigint
language plpgsql
as $$
declare
  v_qtd bigint;
begin
  execute 'select count(*) from (' || p_sql || ') q' into v_qtd;
  return v_qtd;
end;
$$;

-- Quantas linhas o comando (insert/update/delete) afetou.
create or replace function tests.afetadas(p_sql text)
returns bigint
language plpgsql
as $$
declare
  v_qtd bigint;
begin
  execute p_sql;
  get diagnostics v_qtd = row_count;
  return v_qtd;
end;
$$;
