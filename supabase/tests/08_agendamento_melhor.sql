-- =====================================================================
-- Agendamento melhor (D3): categoria, dias livres do calendário,
-- escolher o barbeiro e remarcar.
-- =====================================================================
begin;

create temp table ids (nome text primary key, id uuid) on commit drop;
grant all on ids to authenticated;

insert into ids values ('cliente', tests.criar_usuario('cli8@t.dev', 'Cliente Oito'));
insert into ids values ('outro', tests.criar_usuario('outro8@t.dev', 'Outro Cliente'));

create or replace function pg_temp.entrar_como(p_nome text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', (select id from ids where nome = p_nome)::text, true);
  perform set_config('role', 'authenticated', true);
end;
$$;

-- Próxima quarta-feira (dia em que todos os barbeiros da vitrine trabalham), a partir de daqui a 2 dias.
create or replace function pg_temp.quarta(p_hora text) returns timestamptz language sql stable as $$
  select ((select d from generate_series(tests.dia(2), tests.dia(8), interval '1 day') g(d)
           where extract(dow from d) = 3 limit 1)::date + p_hora::time) at time zone 'America/Sao_Paulo';
$$;

update public.shop_settings set demo_mode = true;
select public.restaurar_demo();

-- ---------- Categoria ----------
select tests.ok(
  (select category from public.services where id = '20000000-0000-0000-0000-000000000001') = 'Cabelo',
  'restaurar_demo devolve a categoria dos servicos da vitrine'
);
select tests.falha(
  $$update public.services set category = repeat('x', 41) where id = '20000000-0000-0000-0000-000000000001'$$,
  'check constraint', 'categoria tem no maximo 40 letras'
);

-- ---------- Dias livres do calendário ----------
select pg_temp.entrar_como('cliente');
select tests.ok(
  tests.linhas($$select * from public.get_available_days(
    array['20000000-0000-0000-0000-000000000001']::uuid[], tests.dia(1), tests.dia(14))$$) > 0,
  'corte tem dias livres nas proximas duas semanas'
);
select tests.ok(
  tests.linhas($$select * from public.get_available_days(
    array['20000000-0000-0000-0000-000000000001']::uuid[], tests.dia(1), tests.dia(14)) d
    where extract(dow from d) in (0, 1)$$) = 0,
  'domingo e segunda (barbearia fechada) nunca aparecem como livres'
);
select tests.ok(
  tests.linhas($$select * from public.get_available_days(
    array['20000000-0000-0000-0000-000000000002']::uuid[], tests.dia(1), tests.dia(14),
    '30000000-0000-0000-0000-000000000003')$$) = 0,
  'Caio nao faz barba: nenhum dia livre para barba com ele'
);
select tests.ok(
  tests.linhas($$select * from public.get_available_days(
    array['20000000-0000-0000-0000-000000000001']::uuid[], tests.dia(1), tests.dia(14),
    '30000000-0000-0000-0000-000000000003') d where extract(dow from d) = 6$$) = 0,
  'Caio nao trabalha sabado: sabado nao aparece quando ele e escolhido'
);
select tests.falha(
  $$select * from public.get_available_days(
    array['20000000-0000-0000-0000-000000000001']::uuid[], tests.dia(1), tests.dia(80))$$,
  'PERIODO_INVALIDO', 'periodo maior que 62 dias e recusado'
);

-- ---------- Escolher o barbeiro ----------
select tests.ok(
  tests.roda($$select public.create_appointment(
    array['20000000-0000-0000-0000-000000000001']::uuid[], pg_temp.quarta('10:00'),
    '30000000-0000-0000-0000-000000000002')$$),
  'cliente agenda escolhendo o barbeiro'
);
select tests.ok(
  tests.linhas($$select 1 from public.appointments
    where barber_id = '30000000-0000-0000-0000-000000000002' and starts_at = pg_temp.quarta('10:00')$$) = 1,
  'o agendamento ficou com o barbeiro escolhido (Diego)'
);
select tests.falha(
  $$select public.create_appointment(
    array['20000000-0000-0000-0000-000000000002']::uuid[], pg_temp.quarta('11:00'),
    '30000000-0000-0000-0000-000000000003')$$,
  'HORARIO_INDISPONIVEL', 'nao agenda barba com quem nao faz barba'
);
reset role;

-- Guarda o id (lido sem RLS) para o "outro" tentar mexer num agendamento que existe.
insert into ids values ('ag', (select id from public.appointments where starts_at = pg_temp.quarta('10:00')
  and barber_id = '30000000-0000-0000-0000-000000000002'));
select tests.ok((select id from ids where nome = 'ag') is not null, 'agendamento do cliente encontrado');

-- ---------- Remarcar ----------
select pg_temp.entrar_como('outro');
select tests.falha(
  format($$select public.reschedule_appointment(%L, pg_temp.quarta('14:00'))$$, (select id from ids where nome = 'ag')),
  'AGENDAMENTO_NAO_ENCONTRADO', 'outro cliente nao remarca o agendamento de quem nao e ele'
);
reset role;

select pg_temp.entrar_como('cliente');
select tests.ok(
  tests.roda(format($$select public.reschedule_appointment(%L, pg_temp.quarta('14:00'),
    '30000000-0000-0000-0000-000000000002')$$, (select id from ids where nome = 'ag'))),
  'cliente remarca o proprio agendamento'
);
select tests.ok(
  tests.linhas($$select 1 from public.appointments where starts_at = pg_temp.quarta('14:00')
    and barber_id = '30000000-0000-0000-0000-000000000002' and status = 'agendado'$$) = 1,
  'o agendamento foi para o novo horario com o mesmo barbeiro'
);
reset role;

rollback;
