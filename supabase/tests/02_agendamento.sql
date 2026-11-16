-- =====================================================================
-- Teste da lógica de agendamento: horários disponíveis, conflito de horário,
-- antecedência, encaixe do admin, remarcação e regras do plano.
-- =====================================================================
begin;

-- ---------- Cenário ----------
select tests.criar_usuario('cli1@t.dev', 'Cliente Um');
select tests.criar_usuario('cli2@t.dev', 'Cliente Dois');
select tests.criar_usuario('barb@t.dev', 'Barbeiro');
select tests.criar_usuario('admin@t.dev', 'Admin');
update public.user_roles set role = 'admin' where user_id = tests.uid('admin@t.dev');
update public.user_roles set role = 'barbeiro' where user_id = tests.uid('barb@t.dev');

update public.shop_settings
set slot_interval_min = 30, min_booking_notice_min = 60, min_cancel_notice_min = 120,
    max_booking_days_ahead = 30, timezone = 'America/Sao_Paulo';

-- S1 = Corte (30 min, R$ 50) / S2 = Barba (20 min, R$ 30)
insert into public.services (id, name, duration_min, price_cents) values
  ('a0000000-0000-0000-0000-000000000001', 'Corte', 30, 5000),
  ('a0000000-0000-0000-0000-000000000002', 'Barba', 20, 3000);

-- B1 faz corte e barba, das 9h às 12h e das 13h às 18h. B2 só corte, das 9h às 11h.
insert into public.barbers (id, display_name, user_id, sort_order) values
  ('b0000000-0000-0000-0000-000000000001', 'B1', tests.uid('barb@t.dev'), 1),
  ('b0000000-0000-0000-0000-000000000002', 'B2', null, 2);
insert into public.barber_services (barber_id, service_id) values
  ('b0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001'),
  ('b0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000002'),
  ('b0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000001');
insert into public.working_hours (barber_id, weekday, start_time, end_time)
select 'b0000000-0000-0000-0000-000000000001'::uuid, d, '09:00'::time, '12:00'::time from generate_series(0, 6) d
union all
select 'b0000000-0000-0000-0000-000000000001'::uuid, d, '13:00'::time, '18:00'::time from generate_series(0, 6) d
union all
select 'b0000000-0000-0000-0000-000000000002'::uuid, d, '09:00'::time, '11:00'::time from generate_series(0, 6) d;

-- =====================================================================
-- Horários disponíveis
-- =====================================================================
reset role;
select tests.entrar('cli1@t.dev');

select tests.ok(
  tests.linhas($$select 1 from public.get_available_slots(
    array['a0000000-0000-0000-0000-000000000001']::uuid[], tests.dia(), 'b0000000-0000-0000-0000-000000000001')$$) = 16,
  'corte de 30 min com B1: 6 horarios de manha + 10 a tarde (respeita o intervalo de almoco)'
);
select tests.ok(
  tests.linhas($$select 1 from public.get_available_slots(
    array['a0000000-0000-0000-0000-000000000001']::uuid[], tests.dia())$$) = 20,
  'qualquer barbeiro: soma os horarios de B1 (16) e B2 (4)'
);
select tests.ok(
  tests.linhas($$select 1 from public.get_available_slots(
    array['a0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000002']::uuid[], tests.dia())$$) = 14,
  'corte + barba (50 min): so B1 faz os dois, e o servico precisa caber antes do fim do periodo'
);
select tests.ok(
  (select max(starts_at) from public.get_available_slots(
    array['a0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000002']::uuid[], tests.dia()))
  = tests.hora('17:00'),
  'ultimo horario de 50 min e 17:00 (17:30 passaria das 18h)'
);
select tests.ok(
  not exists (
    select 1 from public.get_available_slots(
      array['a0000000-0000-0000-0000-000000000001']::uuid[], tests.dia(0))
    where starts_at < now() + interval '60 minutes'),
  'hoje: nenhum horario com menos de 60 min de antecedencia'
);
select tests.ok(
  tests.linhas($$select 1 from public.get_available_slots(
    array['a0000000-0000-0000-0000-000000000001']::uuid[], tests.dia(-1))$$) = 0,
  'nenhum horario no passado'
);
select tests.ok(
  tests.linhas($$select 1 from public.get_available_slots(
    array['a0000000-0000-0000-0000-000000000001']::uuid[], tests.dia(40))$$) = 0,
  'nenhum horario alem do limite de 30 dias'
);
select tests.falha(
  $$select * from public.get_available_slots(array[gen_random_uuid()]::uuid[], tests.dia())$$,
  'SERVICO_INVALIDO', 'servico inexistente e recusado'
);

-- =====================================================================
-- Criar agendamento e conflito de horário
-- =====================================================================
select tests.ok(
  public.create_appointment(
    array['a0000000-0000-0000-0000-000000000001']::uuid[], tests.hora('10:00'),
    'b0000000-0000-0000-0000-000000000001') is not null,
  'cliente agenda corte as 10:00 com B1'
);
select tests.ok(
  (select total_price_cents = 5000 and total_duration_min = 30 and status = 'agendado'
   from public.appointments where starts_at = tests.hora('10:00')),
  'agendamento grava valor, duracao e status calculados pelo servidor'
);
select tests.ok(
  tests.linhas($$select 1 from public.get_available_slots(
    array['a0000000-0000-0000-0000-000000000001']::uuid[], tests.dia(), 'b0000000-0000-0000-0000-000000000001')$$) = 15,
  'o horario das 10:00 some da lista de B1'
);
select tests.ok(
  tests.linhas($$select 1 from public.notification_log where kind = 'confirmacao'$$) = 1,
  'confirmacao entra na fila de notificacoes'
);

reset role;
select tests.entrar('cli2@t.dev');

select tests.falha(
  $$select public.create_appointment(
      array['a0000000-0000-0000-0000-000000000001']::uuid[], tests.hora('10:00'),
      'b0000000-0000-0000-0000-000000000001')$$,
  'HORARIO_INDISPONIVEL', 'outro cliente nao consegue o mesmo horario com o mesmo barbeiro'
);
select tests.ok(
  tests.barbeiro_de(public.create_appointment(
     array['a0000000-0000-0000-0000-000000000001']::uuid[], tests.hora('10:00')))
  = 'b0000000-0000-0000-0000-000000000002',
  'com "qualquer barbeiro", o servidor escolhe quem esta livre (B2)'
);
select tests.falha(
  $$select public.create_appointment(
      array['a0000000-0000-0000-0000-000000000001']::uuid[], tests.hora('10:00'))$$,
  'HORARIO_INDISPONIVEL', 'com os dois barbeiros ocupados as 10:00, ninguem mais agenda'
);
select tests.falha(
  $$select public.create_appointment(
      array['a0000000-0000-0000-0000-000000000001']::uuid[], tests.hora('14:10'),
      'b0000000-0000-0000-0000-000000000001')$$,
  'HORARIO_INDISPONIVEL', 'cliente nao agenda fora da grade (14:10)'
);
select tests.falha(
  $$select public.create_appointment(
      array['a0000000-0000-0000-0000-000000000001']::uuid[], tests.hora('20:00'),
      'b0000000-0000-0000-0000-000000000001')$$,
  'HORARIO_INDISPONIVEL', 'cliente nao agenda fora do expediente'
);
select tests.falha(
  $$select public.create_appointment(
      array['a0000000-0000-0000-0000-000000000001']::uuid[], tests.hora('15:00'),
      'b0000000-0000-0000-0000-000000000001', tests.uid('cli1@t.dev'))$$,
  'SEM_PERMISSAO', 'cliente nao agenda em nome de outro cliente'
);
select tests.falha(
  $$select public.cancel_appointment('f0000000-0000-0000-0000-000000000000')$$,
  'AGENDAMENTO_NAO_ENCONTRADO', 'cancelar agendamento inexistente devolve "nao encontrado"'
);

-- A trava do banco funciona mesmo gravando direto na tabela (sem passar pela função).
reset role;
select tests.falha(
  format($$insert into public.appointments (client_id, barber_id, starts_at, ends_at, total_duration_min, total_price_cents)
    values (%L, 'b0000000-0000-0000-0000-000000000001', %L, %L, 30, 0)$$,
    tests.uid('cli2@t.dev'), tests.hora('10:15'), tests.hora('10:45')),
  'appointments_sem_conflito', 'o BANCO recusa horario sobreposto mesmo em gravacao direta'
);
select tests.ok(
  tests.afetadas(format($$insert into public.appointments (client_id, barber_id, starts_at, ends_at, status, total_duration_min, total_price_cents)
    values (%L, 'b0000000-0000-0000-0000-000000000001', %L, %L, 'cancelado', 30, 0)$$,
    tests.uid('cli2@t.dev'), tests.hora('10:00'), tests.hora('10:30'))) = 1,
  'agendamento cancelado nao bloqueia o horario'
);
select tests.ok(
  tests.afetadas(format($$insert into public.appointments (client_id, barber_id, starts_at, ends_at, total_duration_min, total_price_cents)
    values (%L, 'b0000000-0000-0000-0000-000000000001', %L, %L, 30, 0)$$,
    tests.uid('cli2@t.dev'), tests.hora('10:30'), tests.hora('11:00'))) = 1,
  'horario encostado (10:30 logo apos 10:00-10:30) e permitido'
);

-- cli2 tenta mexer no agendamento do cli1
create temporary table ctx on commit drop as
  select
    (select id from public.appointments
     where client_id = tests.uid('cli1@t.dev') and starts_at = tests.hora('10:00')) as ag_cli1,
    (select id from public.appointments
     where client_id = tests.uid('cli2@t.dev') and barber_id = 'b0000000-0000-0000-0000-000000000002') as ag_cli2;
grant select on ctx to authenticated;

select tests.entrar('cli2@t.dev');
select tests.falha(
  format($$select public.cancel_appointment(%L)$$, (select ag_cli1 from ctx)),
  'AGENDAMENTO_NAO_ENCONTRADO', 'cliente nao cancela agendamento de outro (nem descobre que existe)'
);
select tests.falha(
  format($$select public.reschedule_appointment(%L, %L)$$, (select ag_cli1 from ctx), tests.hora('16:00')),
  'AGENDAMENTO_NAO_ENCONTRADO', 'cliente nao remarca agendamento de outro'
);
select tests.falha(
  format($$select public.set_appointment_status(%L, 'concluido')$$, (select ag_cli2 from ctx)),
  'AGENDAMENTO_NAO_ENCONTRADO', 'cliente nao marca o proprio atendimento como concluido'
);

-- =====================================================================
-- Bloqueios e feriados
-- =====================================================================
reset role;
insert into public.time_off (barber_id, starts_at, ends_at, reason) values
  ('b0000000-0000-0000-0000-000000000001', tests.hora('14:00'), tests.hora('15:00'), 'Dentista'),
  (null, tests.hora('00:00', 4), tests.hora('23:59', 4), 'Feriado');

select tests.entrar('cli1@t.dev');
select tests.ok(
  tests.linhas(format($$select 1 from public.get_available_slots(
    array['a0000000-0000-0000-0000-000000000001']::uuid[], tests.dia(), 'b0000000-0000-0000-0000-000000000001')
    where starts_at >= %L and starts_at < %L$$, tests.hora('14:00'), tests.hora('15:00'))) = 0,
  'bloqueio do barbeiro (14h-15h) tira os horarios dele'
);
select tests.ok(
  tests.linhas($$select 1 from public.get_available_slots(
    array['a0000000-0000-0000-0000-000000000001']::uuid[], tests.dia(4))$$) = 0,
  'feriado da barbearia zera os horarios de todos os barbeiros'
);

-- =====================================================================
-- Remarcar e cancelar
-- =====================================================================
select tests.roda(
  format($$select public.reschedule_appointment(%L, %L)$$, (select ag_cli1 from ctx), tests.hora('16:00'))
);
select tests.ok(
  (select starts_at = tests.hora('16:00') and ends_at = tests.hora('16:30')
   from public.appointments where id = (select ag_cli1 from ctx)),
  'cliente remarca o proprio agendamento para 16:00'
);
select tests.falha(
  format($$select public.reschedule_appointment(%L, %L)$$, (select ag_cli1 from ctx), tests.hora('14:30')),
  'HORARIO_INDISPONIVEL', 'cliente nao remarca para horario bloqueado'
);

reset role;
insert into public.appointments (id, client_id, barber_id, starts_at, ends_at, total_duration_min, total_price_cents)
values ('d0000000-0000-0000-0000-0000000000aa', tests.uid('cli1@t.dev'),
        'b0000000-0000-0000-0000-000000000002', now() + interval '1 hour', now() + interval '90 minutes', 30, 5000);

select tests.entrar('cli1@t.dev');
select tests.falha(
  $$select public.cancel_appointment('d0000000-0000-0000-0000-0000000000aa')$$,
  'ANTECEDENCIA_INSUFICIENTE', 'cliente nao cancela faltando menos de 2h'
);
select tests.falha(
  format($$select public.reschedule_appointment('d0000000-0000-0000-0000-0000000000aa', %L)$$, tests.hora('09:00')),
  'ANTECEDENCIA_INSUFICIENTE', 'cliente nao remarca faltando menos de 2h'
);
select tests.roda(
  format($$select public.cancel_appointment(%L, 'Imprevisto')$$, (select ag_cli1 from ctx))
);
select tests.ok(
  (select status = 'cancelado' and cancelled_at is not null
   from public.appointments where id = (select ag_cli1 from ctx)),
  'cliente cancela com antecedencia suficiente'
);
select tests.falha(
  format($$select public.cancel_appointment(%L)$$, (select ag_cli1 from ctx)),
  'AGENDAMENTO_NAO_PODE_SER_ALTERADO', 'agendamento ja cancelado nao e cancelado de novo'
);

-- =====================================================================
-- Admin: encaixe e cancelamento pela barbearia
-- =====================================================================
reset role;
select tests.entrar('admin@t.dev');

select tests.ok(
  public.create_appointment(
    array['a0000000-0000-0000-0000-000000000001']::uuid[], tests.hora('12:10'),
    'b0000000-0000-0000-0000-000000000001', null, 'Joao sem conta') is not null,
  'admin faz encaixe fora da grade para pessoa sem conta'
);
select tests.ok(
  public.create_appointment(
    array['a0000000-0000-0000-0000-000000000001']::uuid[], tests.hora('17:00'),
    'b0000000-0000-0000-0000-000000000001', tests.uid('cli2@t.dev')) is not null,
  'admin agenda em nome de um cliente'
);
select tests.falha(
  $$select public.create_appointment(
      array['a0000000-0000-0000-0000-000000000001']::uuid[], tests.hora('12:20'),
      'b0000000-0000-0000-0000-000000000001', null, 'Outro encaixe')$$,
  'HORARIO_INDISPONIVEL', 'nem o admin encaixa em cima de outro agendamento'
);
select tests.falha(
  $$select public.create_appointment(
      array['a0000000-0000-0000-0000-000000000001']::uuid[], tests.hora('12:40'), null, null, 'Sem barbeiro')$$,
  'BARBEIRO_OBRIGATORIO', 'encaixe exige escolher o barbeiro'
);
select tests.roda(
  format($$select public.cancel_appointment(%L, 'Barbeiro doente')$$, (select ag_cli2 from ctx))
);
select tests.ok(
  tests.linhas(format($$select 1 from public.notification_log
        where kind = 'cancelamento' and user_id = %L$$, tests.uid('cli2@t.dev'))) = 1,
  'quando a barbearia cancela, o cliente entra na fila de aviso'
);

-- =====================================================================
-- Barbeiro: concluir e marcar falta
-- =====================================================================
reset role;
insert into public.appointments (id, client_id, barber_id, starts_at, ends_at, total_duration_min, total_price_cents) values
  ('d0000000-0000-0000-0000-0000000000b1', tests.uid('cli1@t.dev'), 'b0000000-0000-0000-0000-000000000001',
   now() - interval '3 hours', now() - interval '150 minutes', 30, 5000),
  ('d0000000-0000-0000-0000-0000000000b2', tests.uid('cli1@t.dev'), 'b0000000-0000-0000-0000-000000000002',
   now() - interval '3 hours', now() - interval '150 minutes', 30, 5000);

select tests.entrar('barb@t.dev');
select tests.roda($$select public.set_appointment_status('d0000000-0000-0000-0000-0000000000b1', 'concluido')$$);
select tests.ok(
  (select status = 'concluido' from public.appointments where id = 'd0000000-0000-0000-0000-0000000000b1'),
  'barbeiro marca o proprio atendimento como concluido'
);
select tests.roda($$select public.set_appointment_status('d0000000-0000-0000-0000-0000000000b1', 'falta')$$);
select tests.ok(
  (select status = 'falta' from public.appointments where id = 'd0000000-0000-0000-0000-0000000000b1'),
  'barbeiro corrige para falta'
);
select tests.falha(
  $$select public.set_appointment_status('d0000000-0000-0000-0000-0000000000b2', 'concluido')$$,
  'AGENDAMENTO_NAO_ENCONTRADO', 'barbeiro nao altera atendimento de outro barbeiro'
);
select tests.falha(
  format($$select public.set_appointment_status(%L, 'concluido')$$,
    (select id from public.appointments where starts_at = tests.hora('17:00'))),
  'AGENDAMENTO_FUTURO', 'barbeiro nao conclui atendimento de outro dia no futuro'
);
select tests.falha(
  $$select public.set_appointment_status('d0000000-0000-0000-0000-0000000000b1', 'cancelado')$$,
  'STATUS_INVALIDO', 'funcao de status so aceita concluido ou falta'
);
select tests.falha(
  format($$select public.reschedule_appointment(%L, %L, 'b0000000-0000-0000-0000-000000000002')$$,
    (select id from public.appointments where starts_at = tests.hora('17:00')), tests.hora('09:00')),
  'SEM_PERMISSAO', 'barbeiro nao empurra atendimento para a agenda de outro barbeiro'
);
select tests.roda(
  format($$select public.reschedule_appointment(%L, %L)$$,
    (select id from public.appointments where starts_at = tests.hora('17:00')), tests.hora('17:30'))
);
select tests.ok(
  (select count(*) from public.appointments
   where starts_at = tests.hora('17:30') and barber_id = 'b0000000-0000-0000-0000-000000000001') = 1,
  'barbeiro remarca dentro da propria agenda'
);

-- Barbeiro rebaixado: mesmo com o vínculo antigo no cadastro, perde o acesso na hora.
reset role;
update public.user_roles set role = 'cliente' where user_id = tests.uid('barb@t.dev');
select tests.entrar('barb@t.dev');
select tests.ok(public.current_barber_id() is null, 'ex-barbeiro deixa de ser reconhecido como barbeiro');
select tests.ok(
  tests.linhas($$select 1 from public.appointments$$) = 0,
  'ex-barbeiro nao ve mais a agenda (mesmo com vinculo antigo)'
);
select tests.falha(
  $$select public.set_appointment_status('d0000000-0000-0000-0000-0000000000b1', 'concluido')$$,
  'AGENDAMENTO_NAO_ENCONTRADO', 'ex-barbeiro nao altera mais nenhum atendimento'
);

-- =====================================================================
-- Plano de assinatura: limite de serviços por ciclo
-- Plano cobre só Corte, 2 por ciclo. Dia de teste: hoje + 6.
-- =====================================================================
reset role;
insert into public.plans (id, name, price_cents, services_per_cycle, cancellation_rules) values
  ('c0000000-0000-0000-0000-000000000001', 'Clube Corte', 9900, 2, 'Cancele quando quiser.');
insert into public.plan_services (plan_id, service_id) values
  ('c0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001');
insert into public.subscriptions (id, client_id, plan_id, status, current_period_start, current_period_end) values
  ('e0000000-0000-0000-0000-000000000001', tests.uid('cli1@t.dev'),
   'c0000000-0000-0000-0000-000000000001', 'pendente', current_date, current_date + 30);

select tests.entrar('cli1@t.dev');
select tests.ok(
  tests.preco(public.create_appointment(
     array['a0000000-0000-0000-0000-000000000001']::uuid[], tests.hora('09:00', 6),
     'b0000000-0000-0000-0000-000000000001')) = 5000,
  'assinatura PENDENTE (sem pagamento confirmado) nao da direito a servico'
);

reset role;
update public.subscriptions set status = 'ativa' where id = 'e0000000-0000-0000-0000-000000000001';
select tests.entrar('cli1@t.dev');

select tests.ok(
  tests.preco(public.create_appointment(
     array['a0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000002']::uuid[],
     tests.hora('10:00', 6), 'b0000000-0000-0000-0000-000000000001')) = 3000,
  'assinatura ATIVA: corte coberto pelo plano, barba (fora do plano) cobrada'
);
select tests.ok(
  (select (public.get_my_subscription() ->> 'remaining')::integer) = 1,
  'restam 1 de 2 servicos no ciclo'
);
select tests.ok(
  tests.preco(public.create_appointment(
     array['a0000000-0000-0000-0000-000000000001']::uuid[], tests.hora('13:00', 6),
     'b0000000-0000-0000-0000-000000000001')) = 0,
  'segundo corte tambem coberto pelo plano'
);
select tests.ok(
  (select (public.get_my_subscription() ->> 'remaining')::integer) = 0,
  'saldo do ciclo zera'
);
select tests.ok(
  tests.preco(public.create_appointment(
     array['a0000000-0000-0000-0000-000000000001']::uuid[], tests.hora('14:00', 6),
     'b0000000-0000-0000-0000-000000000001')) = 5000,
  'terceiro corte no ciclo passa do limite e e cobrado'
);
select tests.roda(
  format($$select public.cancel_appointment(%L)$$,
    (select id from public.appointments where starts_at = tests.hora('13:00', 6)))
);
select tests.ok(
  (select (public.get_my_subscription() ->> 'remaining')::integer) = 1,
  'cancelar um agendamento coberto devolve o credito do plano'
);

reset role;
update public.subscriptions set status = 'inadimplente' where id = 'e0000000-0000-0000-0000-000000000001';
select tests.entrar('cli1@t.dev');
select tests.ok(
  tests.preco(public.create_appointment(
     array['a0000000-0000-0000-0000-000000000001']::uuid[], tests.hora('15:00', 6),
     'b0000000-0000-0000-0000-000000000001')) = 5000,
  'assinatura INADIMPLENTE nao da direito a servico'
);

reset role;
rollback;
