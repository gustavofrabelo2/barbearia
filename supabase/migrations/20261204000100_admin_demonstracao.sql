-- =====================================================================
-- 09. Admin de demonstração (só para a demo do portfólio)
--
-- Objetivo: um recrutador abre o site, clica em "Testar como admin" e mexe
-- no painel sem precisar de e-mail nem senha.
--
-- Como fica seguro:
--  - Só funciona com shop_settings.demo_mode = true. O padrão é FALSE:
--    em barbearia de verdade nada disto tem efeito.
--  - Só contas de visitante (login anônimo) viram admin de demonstração.
--  - O admin de demonstração NÃO mexe em papéis (não consegue tirar o admin
--    real), NÃO vê nome/telefone/e-mail de contas reais, NÃO vê pagamentos,
--    consentimentos nem notificações, e NÃO desliga o demo_mode.
--  - Todo dia os dados da vitrine voltam ao original (restaurar_demo).
--
-- Técnica: is_admin() passa a valer também para o admin de demonstração
-- (quando demo_mode), e o que é exclusivo do admin real usa is_admin_real().
-- =====================================================================

-- ---------- Liga/desliga ----------
alter table public.shop_settings add column demo_mode boolean not null default false;

-- ---------- Quem é admin de demonstração ----------
create table public.demo_admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.demo_admins enable row level security;
grant select on public.demo_admins to authenticated;
create policy "admin demo: cada um le so o proprio registro" on public.demo_admins
  for select to authenticated using (user_id = (select auth.uid()));
-- Escrita só pela função entrar_como_admin_demo (security definer).

-- ---------- Funções de papel ----------
create or replace function public.is_admin_real()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = (select auth.uid()) and role = 'admin'
  );
$$;

create or replace function public.is_admin_demo()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce((select s.demo_mode from public.shop_settings s limit 1), false)
     and exists (select 1 from public.demo_admins d where d.user_id = (select auth.uid()));
$$;

-- Admin para o dia a dia da barbearia (serviços, barbeiros, agenda...).
create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select public.is_admin_real() or public.is_admin_demo();
$$;

-- ---------- Entrar como admin de demonstração ----------
create or replace function public.entrar_como_admin_demo()
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'NAO_AUTENTICADO';
  end if;
  if not coalesce((select demo_mode from public.shop_settings limit 1), false) then
    raise exception 'SEM_PERMISSAO';
  end if;
  -- Só conta de visitante: contas reais nunca viram admin por aqui.
  if not exists (select 1 from auth.users where id = auth.uid() and is_anonymous) then
    raise exception 'SEM_PERMISSAO';
  end if;
  insert into public.demo_admins (user_id) values (auth.uid()) on conflict do nothing;
end;
$$;

-- ---------- O que continua exclusivo do admin real ----------
-- Configurações: o admin demo altera, mas nunca desliga o demo_mode.
drop policy "configuracoes: so admin altera" on public.shop_settings;
create policy "configuracoes: so admin altera" on public.shop_settings
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin_real() or (public.is_admin_demo() and demo_mode));

-- Perfis: o admin demo só vê contas de visitante (sem e-mail), nunca dados de pessoas reais.
drop policy "perfil: dono, admin ou barbeiro do cliente le" on public.profiles;
create policy "perfil: dono, admin ou barbeiro do cliente le" on public.profiles
  for select to authenticated using (
    id = (select auth.uid())
    or public.is_admin_real()
    or (public.is_admin_demo() and email is null)
    or (
      public.is_barber()
      and exists (
        select 1 from public.appointments a
        where a.client_id = profiles.id
          and a.barber_id = public.current_barber_id()
      )
    )
  );
drop policy "perfil: admin altera" on public.profiles;
create policy "perfil: admin altera" on public.profiles
  for update to authenticated using (public.is_admin_real()) with check (public.is_admin_real());

-- Papéis
drop policy "papel: dono le o proprio, admin le todos" on public.user_roles;
create policy "papel: dono le o proprio, admin le todos" on public.user_roles
  for select to authenticated using (user_id = (select auth.uid()) or public.is_admin_real());
drop policy "papel: so admin cria" on public.user_roles;
create policy "papel: so admin cria" on public.user_roles
  for insert to authenticated with check (public.is_admin_real());
drop policy "papel: so admin altera" on public.user_roles;
create policy "papel: so admin altera" on public.user_roles
  for update to authenticated using (public.is_admin_real()) with check (public.is_admin_real());
drop policy "papel: so admin apaga" on public.user_roles;
create policy "papel: so admin apaga" on public.user_roles
  for delete to authenticated using (public.is_admin_real());

-- Dados pessoais e financeiros
drop policy "consentimento: dono le, admin le" on public.consents;
create policy "consentimento: dono le, admin le" on public.consents
  for select to authenticated using (user_id = (select auth.uid()) or public.is_admin_real());
drop policy "assinaturas: dono le a propria, admin le todas" on public.subscriptions;
create policy "assinaturas: dono le a propria, admin le todas" on public.subscriptions
  for select to authenticated using (client_id = (select auth.uid()) or public.is_admin_real());
drop policy "pagamentos: dono le os seus, admin le todos" on public.payments;
create policy "pagamentos: dono le os seus, admin le todos" on public.payments
  for select to authenticated using (client_id = (select auth.uid()) or public.is_admin_real());
drop policy "notificacoes: dono le as suas, admin le todas" on public.notification_log;
create policy "notificacoes: dono le as suas, admin le todas" on public.notification_log
  for select to authenticated using (user_id = (select auth.uid()) or public.is_admin_real());

-- Funções de papéis e marketing: só admin real.
create or replace function public.admin_set_role(p_user_id uuid, p_role public.app_role)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.is_admin_real() then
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

create or replace function public.admin_link_barber(p_barber_id uuid, p_user_id uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_anterior uuid;
begin
  if not public.is_admin_real() then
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

create or replace function public.admin_enfileirar_marketing(p_title text, p_body text)
returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  v_qtd integer;
begin
  if not public.is_admin_real() then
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

-- ---------- Agendamentos: o admin demo só lida com visitantes ----------
-- true = agendamento sem conta (encaixe) ou de conta de visitante (anônima).
create or replace function public._cliente_de_demo(p_client_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select p_client_id is null
      or exists (select 1 from auth.users u where u.id = p_client_id and u.is_anonymous);
$$;

-- Ver: o admin demo enxerga só agendamentos de visitantes/encaixes (nunca de clientes reais).
drop policy "agendamentos: cliente le os seus, barbeiro a propria agenda, admin tudo" on public.appointments;
create policy "agendamentos: cliente le os seus, barbeiro a propria agenda, admin tudo"
  on public.appointments
  for select to authenticated using (
    client_id = (select auth.uid())
    or public.is_admin_real()
    or (public.is_admin_demo() and public._cliente_de_demo(client_id))
    or barber_id = public.current_barber_id()
  );

-- Mexer: as funções de cancelar, remarcar, concluir e encaixar gravam como
-- "security definer"; este gatilho barra o admin demo em agendamento de cliente real.
create or replace function public._limitar_admin_demo_agendamentos()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if public.is_admin_real() or not public.is_admin_demo() then
    return coalesce(new, old);
  end if;
  if (tg_op <> 'INSERT' and not public._cliente_de_demo(old.client_id))
     or (tg_op <> 'DELETE' and not public._cliente_de_demo(new.client_id)) then
    raise exception 'SEM_PERMISSAO';
  end if;
  return coalesce(new, old);
end;
$$;
create trigger limitar_admin_demo
  before insert or update or delete on public.appointments
  for each row execute function public._limitar_admin_demo_agendamentos();

-- Barbeiros: o admin demo edita nome, serviços e expediente, mas nunca
-- liga/desliga contas (user_id) nem apaga barbeiro ligado a uma conta.
create or replace function public._limitar_admin_demo_barbeiros()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if public.is_admin_real() or not public.is_admin_demo() then
    return coalesce(new, old);
  end if;
  if (tg_op = 'INSERT' and new.user_id is not null)
     or (tg_op = 'UPDATE' and new.user_id is distinct from old.user_id)
     or (tg_op = 'DELETE' and old.user_id is not null) then
    raise exception 'SEM_PERMISSAO';
  end if;
  return coalesce(new, old);
end;
$$;
create trigger limitar_admin_demo
  before insert or update or delete on public.barbers
  for each row execute function public._limitar_admin_demo_barbeiros();

-- A política de RLS chama esta função com a permissão de quem está logado.
-- Ela só responde "é conta de visitante?", sem devolver dado nenhum.
revoke execute on function public._cliente_de_demo(uuid) from public, anon;
grant execute on function public._cliente_de_demo(uuid) to authenticated, service_role;

-- ---------- Restaurar a vitrine da demo (todo dia) ----------
-- Devolve serviços, barbeiros, expediente, planos e regras aos valores
-- originais e apaga folgas. Não faz nada se demo_mode estiver desligado.
create or replace function public.restaurar_demo()
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not coalesce((select demo_mode from public.shop_settings limit 1), false) then
    return;
  end if;

  update public.shop_settings set
    shop_name = 'Navalha & Co. Barbearia',
    timezone = 'America/Sao_Paulo',
    business_hours = '{"1": [], "2": [["09:00", "19:00"]], "3": [["09:00", "19:00"]], "4": [["09:00", "19:00"]],
                       "5": [["09:00", "20:00"]], "6": [["09:00", "18:00"]], "0": []}'::jsonb,
    slot_interval_min = 30,
    min_booking_notice_min = 60,
    min_cancel_notice_min = 120,
    max_booking_days_ahead = 30,
    reminder_hours = '{24,2}',
    no_show_policy = 'Se não puder vir, cancele com pelo menos 2 horas de antecedência. Após 3 faltas sem aviso, novos agendamentos podem ser bloqueados.';

  -- Serviços da vitrine (ids fixos). Os criados por visitantes somem
  -- (ou ficam desativados, se já tiverem agendamento ligado a eles).
  insert into public.services (id, name, description, duration_min, price_cents, sort_order, active, photo_url) values
    ('20000000-0000-0000-0000-000000000001', 'Corte', 'Corte na tesoura ou máquina, com acabamento.', 30, 4500, 1, true, null),
    ('20000000-0000-0000-0000-000000000002', 'Barba', 'Barba desenhada com toalha quente e navalha.', 20, 3000, 2, true, null),
    ('20000000-0000-0000-0000-000000000003', 'Sobrancelha', 'Alinhamento na navalha.', 10, 1500, 3, true, null),
    ('20000000-0000-0000-0000-000000000004', 'Pezinho', 'Só o acabamento da nuca e laterais.', 15, 2000, 4, true, null),
    ('20000000-0000-0000-0000-000000000005', 'Hidratação', 'Hidratação dos fios com massagem.', 20, 2500, 5, true, null)
  on conflict (id) do update set
    name = excluded.name, description = excluded.description, duration_min = excluded.duration_min,
    price_cents = excluded.price_cents, sort_order = excluded.sort_order, active = true, photo_url = null;
  delete from public.services s
  where s.id::text not like '20000000-0000-0000-0000-00000000000_'
    and not exists (select 1 from public.appointment_services x where x.service_id = s.id);
  update public.services set active = false
  where id::text not like '20000000-0000-0000-0000-00000000000_';

  -- Barbeiros da vitrine
  insert into public.barbers (id, user_id, display_name, bio, sort_order, active, avatar_url) values
    ('30000000-0000-0000-0000-000000000001', null, 'Rafael', 'Especialista em degradê e barba.', 1, true, null),
    ('30000000-0000-0000-0000-000000000002', null, 'Diego', 'Cortes clássicos e tesoura.', 2, true, null),
    ('30000000-0000-0000-0000-000000000003', null, 'Caio', 'Cortes modernos e freestyle.', 3, true, null)
  on conflict (id) do update set
    display_name = excluded.display_name, bio = excluded.bio, sort_order = excluded.sort_order,
    active = true, avatar_url = null;
  delete from public.barbers b
  where b.id::text not like '30000000-0000-0000-0000-00000000000_'
    and not exists (select 1 from public.appointments a where a.barber_id = b.id);
  update public.barbers set active = false
  where id::text not like '30000000-0000-0000-0000-00000000000_';

  -- Quem faz o quê: Rafael e Diego fazem tudo; Caio não faz barba nem hidratação.
  delete from public.barber_services;
  insert into public.barber_services (barber_id, service_id)
  select b.id, s.id
  from public.barbers b cross join public.services s
  where b.id::text like '30000000-0000-0000-0000-00000000000_'
    and s.id::text like '20000000-0000-0000-0000-00000000000_'
    and not (
      b.id = '30000000-0000-0000-0000-000000000003'
      and s.id in ('20000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000005')
    );

  -- Expediente: terça a sábado, 9h-12h e 13h-19h (sábado até 18h). Caio de terça a sexta.
  delete from public.working_hours;
  insert into public.working_hours (barber_id, weekday, start_time, end_time)
  select b.id, d, '09:00'::time, '12:00'::time
  from public.barbers b cross join generate_series(2, 6) d
  where b.id::text like '30000000-0000-0000-0000-00000000000_'
    and not (b.id = '30000000-0000-0000-0000-000000000003' and d = 6)
  union all
  select b.id, d, '13:00'::time, case when d = 6 then '18:00'::time else '19:00'::time end
  from public.barbers b cross join generate_series(2, 6) d
  where b.id::text like '30000000-0000-0000-0000-00000000000_'
    and not (b.id = '30000000-0000-0000-0000-000000000003' and d = 6);

  delete from public.time_off;

  -- Planos
  insert into public.plans (id, name, description, price_cents, billing_interval, services_per_cycle, cancellation_rules, sort_order, active) values
    ('40000000-0000-0000-0000-000000000001', 'Clube Corte', '2 cortes por mês.', 7990, 'mensal', 2,
     'Sem fidelidade. Cancele quando quiser pelo site; o plano vale até o fim do período já pago e não há reembolso proporcional.', 1, true),
    ('40000000-0000-0000-0000-000000000002', 'Clube Completo', '4 serviços por mês entre corte e barba.', 13990, 'mensal', 4,
     'Sem fidelidade. Cancele quando quiser pelo site; o plano vale até o fim do período já pago e não há reembolso proporcional.', 2, true),
    ('40000000-0000-0000-0000-000000000003', 'Ilimitado', 'Corte e barba sem limite no mês.', 19990, 'mensal', null,
     'Sem fidelidade. Cancele quando quiser pelo site; o plano vale até o fim do período já pago e não há reembolso proporcional.', 3, true)
  on conflict (id) do update set
    name = excluded.name, description = excluded.description, price_cents = excluded.price_cents,
    billing_interval = excluded.billing_interval, services_per_cycle = excluded.services_per_cycle,
    cancellation_rules = excluded.cancellation_rules, sort_order = excluded.sort_order, active = true;
  delete from public.plan_services;
  insert into public.plan_services (plan_id, service_id) values
    ('40000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001'),
    ('40000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000001'),
    ('40000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000002'),
    ('40000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000001'),
    ('40000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000002');
end;
$$;

-- ---------- Permissões das funções novas ----------
revoke execute on function public.is_admin_real() from public, anon;
revoke execute on function public.is_admin_demo() from public, anon;
revoke execute on function public.entrar_como_admin_demo() from public, anon;
revoke execute on function public.restaurar_demo() from public, anon, authenticated;
grant execute on function public.is_admin_real() to authenticated, service_role;
grant execute on function public.is_admin_demo() to authenticated, service_role;
grant execute on function public.entrar_como_admin_demo() to authenticated, service_role;
grant execute on function public.restaurar_demo() to service_role;

-- ---------- Agendamento diário (7h UTC = 4h em São Paulo) ----------
do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('restaurar-demo', '0 7 * * *', $cron$select public.restaurar_demo()$cron$);
  end if;
end;
$$;
