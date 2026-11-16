-- =====================================================================
-- 04. Agendamento
--
-- Toda regra crítica fica aqui, no banco:
--  - horários disponíveis (expediente, duração, grade, bloqueios, agendamentos)
--  - antecedência mínima para agendar/cancelar
--  - limite de serviços do plano
-- O app só chama estas funções; ele não consegue gravar agendamento direto.
--
-- Os erros usam códigos (ex.: HORARIO_INDISPONIVEL) que o app traduz em texto.
-- =====================================================================

-- ---------- Enfileira uma notificação (quem envia é a Edge Function send-push) ----------
create or replace function public._enfileirar_notificacao(
  p_user_id uuid,
  p_kind text,
  p_appointment_id uuid,
  p_data jsonb
)
returns void
language sql security definer set search_path = ''
as $$
  insert into public.notification_log (user_id, kind, appointment_id, data)
  values (p_user_id, p_kind, p_appointment_id, coalesce(p_data, '{}'::jsonb));
$$;

-- ---------- O usuário logado é da equipe deste horário? (admin ou o barbeiro dele) ----------
-- Sempre devolve true ou false, NUNCA nulo. Em SQL, comparar com um valor vazio
-- dá "desconhecido" (NULL), e um "if" com NULL não barra ninguém. O coalesce
-- garante que "desconhecido" vire "não".
create or replace function public._e_da_equipe(p_barber_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce(public.is_admin() or p_barber_id = public.current_barber_id(), false);
$$;

-- ---------- Cálculo de horários (uso interno) ----------
-- p_ignorar_antecedencia: true para encaixes do admin
-- p_ignorar_agendamento: ao remarcar, o próprio agendamento não conta como conflito
create or replace function public._calcular_horarios(
  p_service_ids uuid[],
  p_date date,
  p_barber_id uuid,
  p_ignorar_antecedencia boolean,
  p_ignorar_agendamento uuid
)
returns table (barber_id uuid, starts_at timestamptz, ends_at timestamptz)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  v_cfg public.shop_settings;
  v_dur integer;
  v_qtd integer;
  v_dow integer;
begin
  if p_service_ids is null or cardinality(p_service_ids) = 0 then
    raise exception 'SERVICO_OBRIGATORIO';
  end if;

  select * into v_cfg from public.shop_settings limit 1;

  select coalesce(sum(s.duration_min), 0), count(*)
    into v_dur, v_qtd
  from public.services s
  where s.id = any (p_service_ids) and s.active;

  if v_qtd <> (select count(distinct x) from unnest(p_service_ids) as x) then
    raise exception 'SERVICO_INVALIDO';
  end if;

  v_dow := extract(dow from p_date)::integer;

  return query
  select b.id, h.inicio, h.inicio + make_interval(mins => v_dur)
  from public.barbers b
  join public.working_hours wh on wh.barber_id = b.id and wh.weekday = v_dow
  cross join lateral (
    select
      ((p_date + wh.start_time) at time zone v_cfg.timezone)
        + make_interval(mins => n * v_cfg.slot_interval_min) as inicio
    from generate_series(
      0,
      ((extract(epoch from (wh.end_time - wh.start_time))::integer / 60) - v_dur)
        / v_cfg.slot_interval_min
    ) as n
    -- só gera horários se o serviço cabe no período
    where (extract(epoch from (wh.end_time - wh.start_time))::integer / 60) >= v_dur
  ) h
  where b.active
    and (p_barber_id is null or b.id = p_barber_id)
    -- o barbeiro precisa fazer TODOS os serviços escolhidos
    and not exists (
      select 1 from unnest(p_service_ids) as sid
      where not exists (
        select 1 from public.barber_services bs
        where bs.barber_id = b.id and bs.service_id = sid
      )
    )
    and (
      p_ignorar_antecedencia
      or h.inicio >= now() + make_interval(mins => v_cfg.min_booking_notice_min)
    )
    and h.inicio > now()
    and h.inicio < now() + make_interval(days => v_cfg.max_booking_days_ahead)
    -- sem conflito com agendamentos existentes
    and not exists (
      select 1 from public.appointments a
      where a.barber_id = b.id
        and a.status <> 'cancelado'
        and (p_ignorar_agendamento is null or a.id <> p_ignorar_agendamento)
        and tstzrange(a.starts_at, a.ends_at, '[)')
            && tstzrange(h.inicio, h.inicio + make_interval(mins => v_dur), '[)')
    )
    -- sem conflito com bloqueios do barbeiro ou da barbearia (feriados)
    and not exists (
      select 1 from public.time_off t
      where (t.barber_id is null or t.barber_id = b.id)
        and tstzrange(t.starts_at, t.ends_at, '[)')
            && tstzrange(h.inicio, h.inicio + make_interval(mins => v_dur), '[)')
    )
  order by h.inicio, b.sort_order, b.display_name;
end;
$$;

-- ---------- Horários disponíveis (chamada pelo app) ----------
-- p_barber_id vazio = "qualquer barbeiro".
create or replace function public.get_available_slots(
  p_service_ids uuid[],
  p_date date,
  p_barber_id uuid default null
)
returns table (barber_id uuid, starts_at timestamptz, ends_at timestamptz)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'NAO_AUTENTICADO';
  end if;
  return query
  select h.barber_id, h.starts_at, h.ends_at
  from public._calcular_horarios(p_service_ids, p_date, p_barber_id, false, null) h;
end;
$$;

-- ---------- Criar agendamento ----------
-- Cliente: agenda para si mesmo, só em horário da grade e respeitando antecedência.
-- Admin: pode fazer encaixe em nome de um cliente (p_client_id) ou de alguém sem
--        conta (p_guest_name), inclusive fora da grade. Conflito de horário nunca passa.
create or replace function public.create_appointment(
  p_service_ids uuid[],
  p_starts_at timestamptz,
  p_barber_id uuid default null,
  p_client_id uuid default null,
  p_guest_name text default null,
  p_notes text default ''
)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_convidado text := nullif(trim(coalesce(p_guest_name, '')), '');
  v_encaixe boolean;
  v_client uuid;
  v_cfg public.shop_settings;
  v_barber uuid;
  v_dur integer;
  v_qtd integer;
  v_sub_id uuid;
  v_plan_id uuid;
  v_periodo date;
  v_limite integer;
  v_restam integer := 0;
  v_tem_lista boolean := false;
  v_cobertos integer := 0;
  v_total integer := 0;
  v_coberto boolean;
  v_id uuid;
  r record;
begin
  if v_uid is null then
    raise exception 'NAO_AUTENTICADO';
  end if;

  v_encaixe := (p_client_id is not null and p_client_id <> v_uid) or v_convidado is not null;
  if v_encaixe and not public.is_admin() then
    raise exception 'SEM_PERMISSAO';
  end if;

  if v_convidado is not null and p_client_id is null then
    v_client := null;
  else
    v_client := coalesce(p_client_id, v_uid);
    if not exists (select 1 from public.profiles where id = v_client) then
      raise exception 'CLIENTE_INVALIDO';
    end if;
  end if;

  if p_service_ids is null or cardinality(p_service_ids) = 0 then
    raise exception 'SERVICO_OBRIGATORIO';
  end if;

  select coalesce(sum(s.duration_min), 0), count(*)
    into v_dur, v_qtd
  from public.services s
  where s.id = any (p_service_ids) and s.active;

  if v_qtd <> (select count(distinct x) from unnest(p_service_ids) as x) then
    raise exception 'SERVICO_INVALIDO';
  end if;

  select * into v_cfg from public.shop_settings limit 1;

  if v_encaixe then
    if p_barber_id is null then
      raise exception 'BARBEIRO_OBRIGATORIO';
    end if;
    if not exists (select 1 from public.barbers where id = p_barber_id and active) then
      raise exception 'BARBEIRO_INVALIDO';
    end if;
    v_barber := p_barber_id;
  else
    -- O horário pedido precisa existir na lista calculada pelo servidor.
    select h.barber_id into v_barber
    from public._calcular_horarios(
      p_service_ids,
      (p_starts_at at time zone v_cfg.timezone)::date,
      p_barber_id,
      false,
      null
    ) h
    where h.starts_at = p_starts_at
    limit 1;

    if v_barber is null then
      raise exception 'HORARIO_INDISPONIVEL';
    end if;
  end if;

  -- Plano: só assinatura ATIVA (confirmada pelo webhook) dá direito a serviço.
  -- "for update" trava a assinatura para dois agendamentos simultâneos não
  -- gastarem o mesmo crédito.
  if v_client is not null then
    select s.id, s.plan_id, coalesce(s.current_period_start, current_date), p.services_per_cycle
      into v_sub_id, v_plan_id, v_periodo, v_limite
    from public.subscriptions s
    join public.plans p on p.id = s.plan_id
    where s.client_id = v_client and s.status = 'ativa'
    limit 1
    for update of s;

    if v_sub_id is not null then
      if v_limite is null then
        v_restam := 2147483647; -- ilimitado
      else
        select greatest(v_limite - coalesce(sum(u.services_count), 0), 0)::integer
          into v_restam
        from public.subscription_usage u
        where u.subscription_id = v_sub_id and u.period_start = v_periodo;
      end if;
      v_tem_lista := exists (select 1 from public.plan_services ps where ps.plan_id = v_plan_id);
    end if;
  end if;

  begin
    insert into public.appointments (
      client_id, guest_name, barber_id, starts_at, ends_at,
      total_duration_min, total_price_cents, notes, created_by
    )
    values (
      v_client,
      left(v_convidado, 120),
      v_barber,
      p_starts_at,
      p_starts_at + make_interval(mins => v_dur),
      v_dur,
      0,
      left(coalesce(p_notes, ''), 500),
      v_uid
    )
    returning id into v_id;
  exception
    when exclusion_violation then
      -- Outra pessoa pegou o horário neste meio tempo.
      raise exception 'HORARIO_INDISPONIVEL';
  end;

  -- Serviços mais caros primeiro: o plano cobre os de maior valor.
  for r in
    select s.id, s.name, s.duration_min, s.price_cents
    from public.services s
    where s.id = any (p_service_ids)
    order by s.price_cents desc, s.name
  loop
    v_coberto := v_sub_id is not null
      and v_restam > 0
      and (
        not v_tem_lista
        or exists (
          select 1 from public.plan_services ps
          where ps.plan_id = v_plan_id and ps.service_id = r.id
        )
      );

    if v_coberto then
      v_restam := v_restam - 1;
      v_cobertos := v_cobertos + 1;
    else
      v_total := v_total + r.price_cents;
    end if;

    insert into public.appointment_services (
      appointment_id, service_id, service_name, duration_min, price_cents, covered_by_plan
    )
    values (v_id, r.id, r.name, r.duration_min, r.price_cents, v_coberto);
  end loop;

  update public.appointments
  set total_price_cents = v_total,
      subscription_id = case when v_cobertos > 0 then v_sub_id end
  where id = v_id;

  if v_cobertos > 0 then
    insert into public.subscription_usage (subscription_id, appointment_id, period_start, services_count)
    values (v_sub_id, v_id, v_periodo, v_cobertos);
  end if;

  if v_client is not null then
    perform public._enfileirar_notificacao(
      v_client, 'confirmacao', v_id, jsonb_build_object('starts_at', p_starts_at)
    );
  end if;

  return v_id;
end;
$$;

-- ---------- Cancelar ----------
-- Cliente: só o próprio, e respeitando a antecedência mínima.
-- Admin / barbeiro do horário: a qualquer momento (o cliente é avisado).
create or replace function public.cancel_appointment(p_id uuid, p_reason text default null)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_a public.appointments;
  v_cfg public.shop_settings;
  v_equipe boolean;
begin
  if v_uid is null then
    raise exception 'NAO_AUTENTICADO';
  end if;

  select * into v_a from public.appointments where id = p_id for update;
  -- Mesma mensagem para "não existe" e "não é seu": não revela dados de terceiros.
  if not found then
    raise exception 'AGENDAMENTO_NAO_ENCONTRADO';
  end if;
  v_equipe := public._e_da_equipe(v_a.barber_id);
  if not v_equipe and v_a.client_id is distinct from v_uid then
    raise exception 'AGENDAMENTO_NAO_ENCONTRADO';
  end if;
  if v_a.status <> 'agendado' then
    raise exception 'AGENDAMENTO_NAO_PODE_SER_ALTERADO';
  end if;

  if not v_equipe then
    select * into v_cfg from public.shop_settings limit 1;
    if v_a.starts_at - now() < make_interval(mins => v_cfg.min_cancel_notice_min) then
      raise exception 'ANTECEDENCIA_INSUFICIENTE';
    end if;
  end if;

  update public.appointments
  set status = 'cancelado',
      cancelled_at = now(),
      cancelled_by = v_uid,
      cancel_reason = left(p_reason, 300)
  where id = p_id;

  -- Devolve o crédito do plano
  delete from public.subscription_usage where appointment_id = p_id;

  if v_equipe and v_a.client_id is not null and v_a.client_id <> v_uid then
    perform public._enfileirar_notificacao(
      v_a.client_id, 'cancelamento', p_id, jsonb_build_object('starts_at', v_a.starts_at)
    );
  end if;
end;
$$;

-- ---------- Remarcar ----------
create or replace function public.reschedule_appointment(
  p_id uuid,
  p_new_starts_at timestamptz,
  p_barber_id uuid default null
)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_a public.appointments;
  v_cfg public.shop_settings;
  v_equipe boolean;
  v_servicos uuid[];
  v_barber uuid;
begin
  if v_uid is null then
    raise exception 'NAO_AUTENTICADO';
  end if;

  select * into v_a from public.appointments where id = p_id for update;
  if not found then
    raise exception 'AGENDAMENTO_NAO_ENCONTRADO';
  end if;
  v_equipe := public._e_da_equipe(v_a.barber_id);
  if not v_equipe and v_a.client_id is distinct from v_uid then
    raise exception 'AGENDAMENTO_NAO_ENCONTRADO';
  end if;
  if v_a.status <> 'agendado' then
    raise exception 'AGENDAMENTO_NAO_PODE_SER_ALTERADO';
  end if;

  select * into v_cfg from public.shop_settings limit 1;

  if v_equipe then
    v_barber := coalesce(p_barber_id, v_a.barber_id);
    -- Só o admin pode passar o atendimento para outro barbeiro.
    -- O barbeiro remarca apenas dentro da própria agenda.
    if v_barber <> v_a.barber_id and not public.is_admin() then
      raise exception 'SEM_PERMISSAO';
    end if;
    if not exists (select 1 from public.barbers where id = v_barber and active) then
      raise exception 'BARBEIRO_INVALIDO';
    end if;
  else
    if v_a.starts_at - now() < make_interval(mins => v_cfg.min_cancel_notice_min) then
      raise exception 'ANTECEDENCIA_INSUFICIENTE';
    end if;

    select array_agg(s.service_id) into v_servicos
    from public.appointment_services s
    where s.appointment_id = p_id;

    select h.barber_id into v_barber
    from public._calcular_horarios(
      v_servicos,
      (p_new_starts_at at time zone v_cfg.timezone)::date,
      p_barber_id,
      false,
      p_id
    ) h
    where h.starts_at = p_new_starts_at
    limit 1;

    if v_barber is null then
      raise exception 'HORARIO_INDISPONIVEL';
    end if;
  end if;

  begin
    update public.appointments
    set barber_id = v_barber,
        starts_at = p_new_starts_at,
        ends_at = p_new_starts_at + make_interval(mins => v_a.total_duration_min),
        reminders_sent = '{}'
    where id = p_id;
  exception
    when exclusion_violation then
      raise exception 'HORARIO_INDISPONIVEL';
  end;

  if v_equipe and v_a.client_id is not null and v_a.client_id <> v_uid then
    perform public._enfileirar_notificacao(
      v_a.client_id, 'remarcacao', p_id, jsonb_build_object('starts_at', p_new_starts_at)
    );
  end if;
end;
$$;

-- ---------- Concluir / marcar falta (barbeiro do horário ou admin) ----------
create or replace function public.set_appointment_status(
  p_id uuid,
  p_status public.appointment_status
)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_a public.appointments;
  v_cfg public.shop_settings;
begin
  if auth.uid() is null then
    raise exception 'NAO_AUTENTICADO';
  end if;
  if p_status not in ('concluido', 'falta') then
    raise exception 'STATUS_INVALIDO';
  end if;

  select * into v_a from public.appointments where id = p_id for update;

  if not found or not public._e_da_equipe(v_a.barber_id) then
    raise exception 'AGENDAMENTO_NAO_ENCONTRADO';
  end if;
  if v_a.status = 'cancelado' then
    raise exception 'AGENDAMENTO_NAO_PODE_SER_ALTERADO';
  end if;

  select * into v_cfg from public.shop_settings limit 1;

  -- Não dá para concluir atendimento de outro dia no futuro,
  -- nem marcar falta antes da hora marcada.
  if (v_a.starts_at at time zone v_cfg.timezone)::date > (now() at time zone v_cfg.timezone)::date
     or (p_status = 'falta' and v_a.starts_at > now()) then
    raise exception 'AGENDAMENTO_FUTURO';
  end if;

  update public.appointments set status = p_status where id = p_id;
end;
$$;

-- ---------- Permissões ----------
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on all functions in schema public to service_role;

grant execute on function public.is_admin() to authenticated;
grant execute on function public.is_barber() to authenticated;
grant execute on function public.current_barber_id() to authenticated;
grant execute on function public.get_available_slots(uuid[], date, uuid) to authenticated;
grant execute on function public.create_appointment(uuid[], timestamptz, uuid, uuid, text, text) to authenticated;
grant execute on function public.cancel_appointment(uuid, text) to authenticated;
grant execute on function public.reschedule_appointment(uuid, timestamptz, uuid) to authenticated;
grant execute on function public.set_appointment_status(uuid, public.appointment_status) to authenticated;
