-- =====================================================================
-- Fotos (Storage) e encaixe feito pelo admin pelo painel.
-- =====================================================================
begin;

create temp table ids (nome text primary key, id uuid) on commit drop;
grant all on ids to authenticated;

insert into ids values ('admin', tests.criar_usuario('admin7@t.dev', 'Admin Real'));
insert into ids values ('cliente', tests.criar_usuario('cli7@t.dev', 'Cliente Real'));
insert into ids values ('visita', tests.criar_usuario('visita7@t.dev', 'Visitante'));
update public.user_roles set role = 'admin' where user_id = (select id from ids where nome = 'admin');
update auth.users set is_anonymous = true, email = null where id = (select id from ids where nome = 'visita');
update public.profiles set email = null where id = (select id from ids where nome = 'visita');

create or replace function pg_temp.entrar_como(p_nome text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', (select id from ids where nome = p_nome)::text, true);
  perform set_config('role', 'authenticated', true);
end;
$$;

-- Envia um arquivo "de mentira" (só a linha que o Storage grava).
create or replace function pg_temp.enviar(p_caminho text) returns bigint language plpgsql as $$
begin
  return tests.afetadas(format(
    'insert into storage.objects (bucket_id, name, owner_id) values (%L, %L, auth.uid()::text)',
    'fotos', p_caminho
  ));
end;
$$;

update public.shop_settings set demo_mode = true;
select public.restaurar_demo();

-- ---------- Caminho da foto: nada de link de fora ----------
select tests.falha(
  $$update public.services set photo_url = 'https://exemplo.com/x.png' where id = '20000000-0000-0000-0000-000000000001'$$,
  'check constraint', 'servico nao aceita foto hospedada em outro site'
);
select tests.falha(
  $$update public.barbers set avatar_url = 'servicos/../x.webp' where id = '30000000-0000-0000-0000-000000000001'$$,
  'check constraint', 'barbeiro nao aceita caminho fora da pasta dele'
);
select tests.ok(
  tests.afetadas($$update public.services set photo_url = 'servicos/20000000-0000-0000-0000-000000000001/abc_1.webp'
    where id = '20000000-0000-0000-0000-000000000001'$$) = 1,
  'servico aceita caminho da pasta de fotos'
);

-- ---------- Quem pode enviar ----------
select pg_temp.entrar_como('cliente');
select tests.falha($$select pg_temp.enviar('servicos/x/1.webp')$$, 'row-level security', 'cliente nao envia foto');
reset role;

select pg_temp.entrar_como('visita');
select tests.falha($$select pg_temp.enviar('servicos/x/1.webp')$$, 'row-level security',
  'visitante (antes de virar admin demo) nao envia foto');
select public.entrar_como_admin_demo();
select tests.ok(pg_temp.enviar('servicos/x/1.webp') = 1, 'admin demo envia foto');
select tests.falha($$select pg_temp.enviar('outra-pasta/x/2.webp')$$, 'row-level security',
  'admin demo nao envia fora das pastas servicos e barbeiros');
-- Mais 19 (total 20, o limite)
select tests.ok(
  tests.afetadas($$insert into storage.objects (bucket_id, name, owner_id)
    select 'fotos', 'barbeiros/x/' || g || '.webp', auth.uid()::text from generate_series(2, 20) g$$) = 19,
  'admin demo envia ate 20 fotos'
);
select tests.falha($$select pg_temp.enviar('servicos/x/21.webp')$$, 'row-level security',
  'admin demo nao passa de 20 fotos');
reset role;

select pg_temp.entrar_como('admin');
select tests.ok(pg_temp.enviar('servicos/y/real.webp') = 1, 'admin real envia foto (sem limite da demo)');
reset role;

-- ---------- Quem pode apagar ----------
select pg_temp.entrar_como('visita');
select tests.ok(
  tests.afetadas($$delete from storage.objects where name = 'servicos/y/real.webp'$$) = 0,
  'admin demo nao apaga foto enviada pelo admin real'
);
select tests.ok(
  tests.afetadas($$delete from storage.objects where name = 'servicos/x/1.webp'$$) = 1,
  'admin demo apaga a propria foto'
);
reset role;

-- ---------- Encaixe pelo painel ----------
select pg_temp.entrar_como('visita');
select tests.ok(
  tests.roda($$select public.create_appointment(
    array['20000000-0000-0000-0000-000000000001']::uuid[], tests.hora('10:00', 2),
    '30000000-0000-0000-0000-000000000001', null, 'Cliente de balcao', 'tel 99999-0000')$$),
  'admin demo faz encaixe com nome de quem nao tem conta'
);
select tests.ok(
  tests.linhas($$select 1 from public.appointments where guest_name = 'Cliente de balcao' and notes = 'tel 99999-0000'$$) = 1,
  'admin demo ve o encaixe que fez (com a observacao)'
);
select tests.falha(
  format($$select public.create_appointment(array['20000000-0000-0000-0000-000000000001']::uuid[],
    tests.hora('11:00', 2), '30000000-0000-0000-0000-000000000001', %L)$$, (select id from ids where nome = 'cliente')),
  'SEM_PERMISSAO', 'admin demo nao agenda em nome de cliente real'
);
select tests.falha(
  $$select public.create_appointment(array['20000000-0000-0000-0000-000000000001']::uuid[],
    tests.hora('10:00', 2), '30000000-0000-0000-0000-000000000001', null, 'Outro')$$,
  'HORARIO_INDISPONIVEL', 'encaixe nao passa por cima de outro horario'
);
reset role;

select pg_temp.entrar_como('cliente');
select tests.falha(
  $$select public.create_appointment(array['20000000-0000-0000-0000-000000000001']::uuid[],
    tests.hora('15:00', 2), '30000000-0000-0000-0000-000000000001', null, 'Penetra')$$,
  'SEM_PERMISSAO', 'cliente comum nao faz encaixe'
);
reset role;

rollback;
