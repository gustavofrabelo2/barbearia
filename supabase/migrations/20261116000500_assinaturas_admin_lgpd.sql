-- =====================================================================
-- 05. Assinaturas (leitura), painel do admin, notificações e LGPD
-- =====================================================================

-- ---------- Minha assinatura (com quantos serviços restam no ciclo) ----------
create or replace function public.get_my_subscription()
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'id', s.id,
    'status', s.status,
    'checkout_url', s.checkout_url,
    'current_period_start', s.current_period_start,
    'current_period_end', s.current_period_end,
    'next_due_date', s.next_due_date,
    'plan', jsonb_build_object(
      'id', p.id,
      'name', p.name,
      'description', p.description,
      'price_cents', p.price_cents,
      'billing_interval', p.billing_interval,
      'services_per_cycle', p.services_per_cycle,
      'cancellation_rules', p.cancellation_rules
    ),
    'used', u.usados,
    -- null = ilimitado
    'remaining',
      case
        when p.services_per_cycle is null then null
        else greatest(p.services_per_cycle - u.usados, 0)
      end
  )
  from public.subscriptions s
  join public.plans p on p.id = s.plan_id
  cross join lateral (
    select coalesce(sum(su.services_count), 0)::integer as usados
    from public.subscription_usage su
    where su.subscription_id = s.id
      and su.period_start = coalesce(s.current_period_start, current_date)
  ) u
  where s.client_id = (select auth.uid())
    and s.status in ('pendente', 'ativa', 'inadimplente')
  limit 1;
$$;

-- ---------- Painel do admin ----------
create or replace function public.admin_dashboard()
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_tz text;
  v_hoje date;
  v_mes timestamp;
  v_concluidos integer;
  v_faltas integer;
begin
  if not public.is_admin() then
    raise exception 'SEM_PERMISSAO';
  end if;

  select timezone into v_tz from public.shop_settings limit 1;
  v_hoje := (now() at time zone v_tz)::date;
  v_mes := date_trunc('month', now() at time zone v_tz);

  select
    count(*) filter (where a.status = 'concluido'),
    count(*) filter (where a.status = 'falta')
    into v_concluidos, v_faltas
  from public.appointments a
  where a.starts_at >= now() - interval '30 days' and a.starts_at <= now();

  return jsonb_build_object(
    'agendamentos_hoje', (
      select count(*) from public.appointments a
      where a.status <> 'cancelado'
        and (a.starts_at at time zone v_tz)::date = v_hoje
    ),
    -- Estimativa: atendimentos do mês (agendados + concluídos) + mensalidades confirmadas
    'faturamento_mes_cents', (
      select coalesce(sum(a.total_price_cents), 0) from public.appointments a
      where a.status in ('agendado', 'concluido')
        and date_trunc('month', a.starts_at at time zone v_tz) = v_mes
    ) + (
      select coalesce(sum(p.value_cents), 0) from public.payments p
      where p.status = 'confirmado'
        and p.subscription_id is not null
        and date_trunc('month', p.paid_at at time zone v_tz) = v_mes
    ),
    'assinantes_ativos', (
      select count(*) from public.subscriptions s where s.status = 'ativa'
    ),
    'assinantes_inadimplentes', (
      select count(*) from public.subscriptions s where s.status = 'inadimplente'
    ),
    -- Faltas dos últimos 30 dias, em % (null se não houve atendimento)
    'taxa_faltas', case
      when v_concluidos + v_faltas = 0 then null
      else round(100.0 * v_faltas / (v_concluidos + v_faltas), 1)
    end
  );
end;
$$;

-- ---------- Trocar o papel de um usuário (só admin) ----------
create or replace function public.admin_set_role(p_user_id uuid, p_role public.app_role)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'SEM_PERMISSAO';
  end if;
  if not exists (select 1 from public.profiles where id = p_user_id) then
    raise exception 'CLIENTE_INVALIDO';
  end if;
  -- A barbearia nunca pode ficar sem nenhum admin.
  if p_role <> 'admin'
     and exists (select 1 from public.user_roles where user_id = p_user_id and role = 'admin')
     and (select count(*) from public.user_roles where role = 'admin') <= 1 then
    raise exception 'ULTIMO_ADMIN';
  end if;

  insert into public.user_roles (user_id, role, updated_by)
  values (p_user_id, p_role, auth.uid())
  on conflict (user_id) do update
    set role = excluded.role, updated_by = excluded.updated_by;

  -- Quem volta a ser cliente perde também o vínculo com o cadastro de barbeiro.
  if p_role = 'cliente' then
    update public.barbers set user_id = null where user_id = p_user_id;
  end if;
end;
$$;

-- ---------- Vincular um usuário do app a um barbeiro (só admin) ----------
-- Vincular promove o usuário a "barbeiro"; desvincular devolve para "cliente".
-- Quem é admin continua admin.
create or replace function public.admin_link_barber(p_barber_id uuid, p_user_id uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_anterior uuid;
begin
  if not public.is_admin() then
    raise exception 'SEM_PERMISSAO';
  end if;

  select user_id into v_anterior from public.barbers where id = p_barber_id for update;
  if not found then
    raise exception 'BARBEIRO_INVALIDO';
  end if;
  if p_user_id is not null and not exists (select 1 from public.profiles where id = p_user_id) then
    raise exception 'CLIENTE_INVALIDO';
  end if;
  if p_user_id is not null
     and exists (select 1 from public.barbers where user_id = p_user_id and id <> p_barber_id) then
    raise exception 'USUARIO_JA_VINCULADO';
  end if;

  update public.barbers set user_id = p_user_id where id = p_barber_id;

  if v_anterior is not null and v_anterior is distinct from p_user_id then
    update public.user_roles set role = 'cliente', updated_by = auth.uid()
    where user_id = v_anterior and role = 'barbeiro';
  end if;
  if p_user_id is not null then
    update public.user_roles set role = 'barbeiro', updated_by = auth.uid()
    where user_id = p_user_id and role = 'cliente';
  end if;
end;
$$;

-- ---------- Marketing: enfileira push SÓ para quem consentiu ----------
create or replace function public.admin_enfileirar_marketing(p_title text, p_body text)
returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  v_qtd integer;
begin
  if not public.is_admin() then
    raise exception 'SEM_PERMISSAO';
  end if;
  if nullif(trim(coalesce(p_title, '')), '') is null
     or nullif(trim(coalesce(p_body, '')), '') is null then
    raise exception 'MENSAGEM_OBRIGATORIA';
  end if;

  insert into public.notification_log (user_id, kind, title, body)
  select p.id, 'marketing', left(trim(p_title), 80), left(trim(p_body), 240)
  from public.profiles p
  where p.marketing_opt_in;

  get diagnostics v_qtd = row_count;
  return v_qtd;
end;
$$;

-- ---------- Lembretes: enfileira os que estão na hora (chamada pela Edge Function) ----------
-- Regras:
--  - só agendamentos "agendado" de clientes que aceitam lembrete
--  - cada antecedência (ex.: 24h e 2h) é enviada uma única vez
--  - não manda lembrete de 24h para quem marcou com menos de 24h
--  - se dois lembretes vencerem juntos, manda só o mais próximo do horário
create or replace function public.enfileirar_lembretes()
returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  v_horas integer[];
  v_qtd integer := 0;
  r record;
begin
  select reminder_hours into v_horas from public.shop_settings limit 1;

  for r in
    select a.id, a.client_id, a.starts_at, array_agg(h) as horas, min(h) as menor
    from public.appointments a
    join public.profiles p on p.id = a.client_id
    cross join unnest(v_horas) as h
    where a.status = 'agendado'
      and p.notif_reminders
      and a.starts_at > now()
      and a.starts_at <= now() + make_interval(hours => h)
      and a.created_at <= a.starts_at - make_interval(hours => h)
      and not (h = any (a.reminders_sent))
    group by a.id, a.client_id, a.starts_at
  loop
    perform public._enfileirar_notificacao(
      r.client_id,
      'lembrete',
      r.id,
      jsonb_build_object('starts_at', r.starts_at, 'horas', r.menor)
    );
    update public.appointments
    set reminders_sent = reminders_sent || r.horas
    where id = r.id;
    v_qtd := v_qtd + 1;
  end loop;

  return v_qtd;
end;
$$;

-- ---------- LGPD: exportar meus dados ----------
create or replace function public.export_my_data()
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'NAO_AUTENTICADO';
  end if;

  return jsonb_build_object(
    'gerado_em', now(),
    'perfil', (
      select jsonb_build_object(
        'nome', p.full_name,
        'telefone', p.phone,
        'email', p.email,
        'lembretes_ativos', p.notif_reminders,
        'aceita_marketing', p.marketing_opt_in,
        'criado_em', p.created_at
      )
      from public.profiles p where p.id = v_uid
    ),
    'consentimentos', (
      select coalesce(
        jsonb_agg(
          jsonb_build_object('tipo', c.kind, 'aceito', c.granted, 'data', c.created_at)
          order by c.created_at
        ),
        '[]'::jsonb
      )
      from public.consents c where c.user_id = v_uid
    ),
    'agendamentos', (
      select coalesce(
        jsonb_agg(
          jsonb_build_object(
            'inicio', a.starts_at,
            'fim', a.ends_at,
            'status', a.status,
            'valor_centavos', a.total_price_cents,
            'barbeiro', b.display_name,
            'servicos', (
              select coalesce(jsonb_agg(s.service_name), '[]'::jsonb)
              from public.appointment_services s where s.appointment_id = a.id
            )
          )
          order by a.starts_at
        ),
        '[]'::jsonb
      )
      from public.appointments a
      join public.barbers b on b.id = a.barber_id
      where a.client_id = v_uid
    ),
    'assinaturas', (
      select coalesce(
        jsonb_agg(
          jsonb_build_object(
            'plano', p.name,
            'status', s.status,
            'inicio', s.created_at,
            'cancelada_em', s.cancelled_at
          )
          order by s.created_at
        ),
        '[]'::jsonb
      )
      from public.subscriptions s
      join public.plans p on p.id = s.plan_id
      where s.client_id = v_uid
    ),
    'pagamentos', (
      select coalesce(
        jsonb_agg(
          jsonb_build_object(
            'valor_centavos', pg.value_cents,
            'status', pg.status,
            'vencimento', pg.due_date,
            'pago_em', pg.paid_at
          )
          order by pg.created_at
        ),
        '[]'::jsonb
      )
      from public.payments pg where pg.client_id = v_uid
    )
  );
end;
$$;

-- ---------- LGPD: preparar exclusão de conta (chamada pela Edge Function delete-account) ----------
-- Cancela os agendamentos futuros e apaga observações (podem conter dado pessoal).
-- Depois a Edge Function apaga o usuário do Auth; os vínculos em agendamentos,
-- assinaturas e pagamentos viram "vazio" (on delete set null), mantendo só os
-- números que a barbearia precisa para o financeiro, sem identificar a pessoa.
create or replace function public.preparar_exclusao_conta(p_user_id uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  update public.appointments
  set status = 'cancelado',
      cancelled_at = now(),
      cancel_reason = 'Conta excluída'
  where client_id = p_user_id and status = 'agendado' and starts_at > now();

  delete from public.subscription_usage su
  using public.appointments a
  where su.appointment_id = a.id and a.client_id = p_user_id and a.status = 'cancelado';

  update public.appointments set notes = '', guest_name = null where client_id = p_user_id;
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
grant execute on function public.get_my_subscription() to authenticated;
grant execute on function public.admin_dashboard() to authenticated;
grant execute on function public.admin_set_role(uuid, public.app_role) to authenticated;
grant execute on function public.admin_link_barber(uuid, uuid) to authenticated;
grant execute on function public.admin_enfileirar_marketing(text, text) to authenticated;
grant execute on function public.export_my_data() to authenticated;
-- enfileirar_lembretes e preparar_exclusao_conta: só service_role (Edge Functions).
