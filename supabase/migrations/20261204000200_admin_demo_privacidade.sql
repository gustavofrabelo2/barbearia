-- =====================================================================
-- 10. Admin de demonstração: mais privacidade (revisão de segurança)
--
-- 1) Encaixe (agendamento sem conta) feito pelo admin REAL leva o nome de uma
--    pessoa de verdade (guest_name). O admin demo só vê encaixes criados por
--    visitantes (ou sem autor), nunca os do admin real.
-- 2) O painel (admin_dashboard) do admin demo só conta agendamentos e
--    assinaturas de visitantes, e não mostra pagamentos reais.
-- =====================================================================

-- true = agendamento "de demonstração": de conta de visitante, ou encaixe
-- criado por visitante. Na dúvida (autor desconhecido, ex.: conta apagada),
-- é tratado como real e fica escondido do admin demo.
create or replace function public._agendamento_de_demo(p_client_id uuid, p_criado_por uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select case
    when p_client_id is not null then
      exists (select 1 from auth.users u where u.id = p_client_id and u.is_anonymous)
    else
      p_criado_por is not null
      and exists (select 1 from auth.users u where u.id = p_criado_por and u.is_anonymous)
  end;
$$;
revoke execute on function public._agendamento_de_demo(uuid, uuid) from public, anon;
grant execute on function public._agendamento_de_demo(uuid, uuid) to authenticated, service_role;

drop policy "agendamentos: cliente le os seus, barbeiro a propria agenda, admin tudo" on public.appointments;
create policy "agendamentos: cliente le os seus, barbeiro a propria agenda, admin tudo"
  on public.appointments
  for select to authenticated using (
    client_id = (select auth.uid())
    or public.is_admin_real()
    or (public.is_admin_demo() and public._agendamento_de_demo(client_id, created_by))
    or barber_id = public.current_barber_id()
  );

create or replace function public._limitar_admin_demo_agendamentos()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if public.is_admin_real() or not public.is_admin_demo() then
    return coalesce(new, old);
  end if;
  -- Num encaixe novo, o autor é quem está criando (o admin demo, que é visitante).
  if (tg_op <> 'INSERT' and not public._agendamento_de_demo(old.client_id, old.created_by))
     or (tg_op <> 'DELETE' and not public._agendamento_de_demo(new.client_id, coalesce(new.created_by, auth.uid()))) then
    raise exception 'SEM_PERMISSAO';
  end if;
  return coalesce(new, old);
end;
$$;

-- Painel: o admin real vê tudo; o admin demo, só o que é de visitante.
create or replace function public.admin_dashboard()
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_tz text;
  v_hoje date;
  v_mes timestamp;
  v_real boolean;
  v_concluidos integer;
  v_faltas integer;
begin
  if not public.is_admin() then
    raise exception 'SEM_PERMISSAO';
  end if;
  v_real := public.is_admin_real();

  select timezone into v_tz from public.shop_settings limit 1;
  v_hoje := (now() at time zone v_tz)::date;
  v_mes := date_trunc('month', now() at time zone v_tz);

  select
    count(*) filter (where a.status = 'concluido'),
    count(*) filter (where a.status = 'falta')
    into v_concluidos, v_faltas
  from public.appointments a
  where a.starts_at >= now() - interval '30 days' and a.starts_at <= now()
    and (v_real or public._agendamento_de_demo(a.client_id, a.created_by));

  return jsonb_build_object(
    'agendamentos_hoje', (
      select count(*) from public.appointments a
      where a.status <> 'cancelado'
        and (a.starts_at at time zone v_tz)::date = v_hoje
        and (v_real or public._agendamento_de_demo(a.client_id, a.created_by))
    ),
    'faturamento_mes_cents', (
      select coalesce(sum(a.total_price_cents), 0) from public.appointments a
      where a.status in ('agendado', 'concluido')
        and date_trunc('month', a.starts_at at time zone v_tz) = v_mes
        and (v_real or public._agendamento_de_demo(a.client_id, a.created_by))
    ) + (
      -- Pagamentos reais nunca entram na conta do admin demo.
      select coalesce(sum(p.value_cents), 0) from public.payments p
      where v_real
        and p.status = 'confirmado'
        and p.subscription_id is not null
        and date_trunc('month', p.paid_at at time zone v_tz) = v_mes
    ),
    'assinantes_ativos', (
      select count(*) from public.subscriptions s
      where s.status = 'ativa' and (v_real or public._cliente_de_demo(s.client_id))
    ),
    'assinantes_inadimplentes', (
      select count(*) from public.subscriptions s
      where s.status = 'inadimplente' and (v_real or public._cliente_de_demo(s.client_id))
    ),
    'taxa_faltas', case
      when v_concluidos + v_faltas = 0 then null
      else round(100.0 * v_faltas / (v_concluidos + v_faltas), 1)
    end
  );
end;
$$;
