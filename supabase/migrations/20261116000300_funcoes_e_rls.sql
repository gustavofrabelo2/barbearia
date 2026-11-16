-- =====================================================================
-- 03. Funções auxiliares, gatilhos e RLS (Row Level Security)
--
-- RLS = o banco confere, linha por linha, se quem está pedindo pode ver/alterar.
-- Mesmo que alguém use a anon key fora do app, só enxerga o que as políticas deixam.
-- =====================================================================

-- ---------- Funções de papel ----------
-- security definer: rodam com permissão do dono para conseguir ler user_roles.
-- search_path vazio: impede que alguém "troque" tabelas/funções por versões falsas.
create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = (select auth.uid()) and role = 'admin'
  );
$$;

create or replace function public.is_barber()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = (select auth.uid()) and role = 'barbeiro'
  );
$$;

-- ID do cadastro de barbeiro do usuário logado (vazio se não for barbeiro).
-- Só vale enquanto a pessoa AINDA tem papel de barbeiro (ou admin, pois o dono
-- também pode atender) e o cadastro está ativo. Assim, quem foi rebaixado ou
-- desativado perde o acesso à agenda na hora, mesmo que o vínculo antigo exista.
create or replace function public.current_barber_id()
returns uuid
language sql stable security definer set search_path = ''
as $$
  select b.id
  from public.barbers b
  join public.user_roles r on r.user_id = b.user_id
  where b.user_id = (select auth.uid())
    and b.active
    and r.role in ('barbeiro', 'admin')
  limit 1;
$$;

-- ---------- updated_at automático ----------
create or replace function public._set_updated_at()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger set_updated_at before update on public.shop_settings
  for each row execute function public._set_updated_at();
create trigger set_updated_at before update on public.profiles
  for each row execute function public._set_updated_at();
create trigger set_updated_at before update on public.user_roles
  for each row execute function public._set_updated_at();
create trigger set_updated_at before update on public.services
  for each row execute function public._set_updated_at();
create trigger set_updated_at before update on public.barbers
  for each row execute function public._set_updated_at();
create trigger set_updated_at before update on public.plans
  for each row execute function public._set_updated_at();
create trigger set_updated_at before update on public.subscriptions
  for each row execute function public._set_updated_at();
create trigger set_updated_at before update on public.appointments
  for each row execute function public._set_updated_at();
create trigger set_updated_at before update on public.payments
  for each row execute function public._set_updated_at();

-- ---------- Novo usuário: cria perfil, papel "cliente" e consentimentos ----------
-- O papel NUNCA é lido dos dados enviados pelo usuário: todo mundo nasce "cliente".
create or replace function public._handle_new_user()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  insert into public.profiles (id, full_name, phone, email)
  values (
    new.id,
    left(coalesce(v_meta ->> 'full_name', ''), 120),
    nullif(left(coalesce(v_meta ->> 'phone', ''), 20), ''),
    new.email
  );

  insert into public.user_roles (user_id, role) values (new.id, 'cliente');

  insert into public.consents (user_id, kind, granted) values
    (new.id, 'termos', coalesce(v_meta ->> 'accepted_terms', '') = 'true'),
    (new.id, 'privacidade', coalesce(v_meta ->> 'accepted_terms', '') = 'true'),
    -- Marketing é opcional e começa desligado
    (new.id, 'marketing', coalesce(v_meta ->> 'marketing_opt_in', '') = 'true');

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public._handle_new_user();

-- Mantém o e-mail do perfil igual ao do login
create or replace function public._sync_user_email()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update public.profiles set email = new.email where id = new.id;
  return new;
end;
$$;

create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row
  when (old.email is distinct from new.email)
  execute function public._sync_user_email();

-- Espelha o último consentimento de marketing no perfil
create or replace function public._sync_marketing_consent()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.kind = 'marketing' then
    update public.profiles set marketing_opt_in = new.granted where id = new.user_id;
  end if;
  return new;
end;
$$;

create trigger on_consent_inserted
  after insert on public.consents
  for each row execute function public._sync_marketing_consent();

-- Linha única de configurações
insert into public.shop_settings default values on conflict do nothing;

-- =====================================================================
-- Permissões de tabela
-- Começa do zero: tira tudo de anon (visitante sem login) e de authenticated,
-- e devolve só o necessário. O RLS ainda filtra as linhas por cima disso.
-- =====================================================================
revoke all on all tables in schema public from anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;
grant all on all tables in schema public to service_role;

grant select on public.shop_settings to authenticated;
grant update on public.shop_settings to authenticated;

grant select on public.profiles to authenticated;
-- O usuário só pode alterar estas colunas do perfil.
-- (asaas_customer_id, marketing_opt_in e email ficam de fora de propósito.)
grant update (full_name, phone, avatar_url, notif_reminders) on public.profiles to authenticated;

grant select, insert, update, delete on public.user_roles to authenticated;
grant select, insert on public.consents to authenticated;

grant select, insert, update, delete on public.services to authenticated;
grant select, insert, update, delete on public.barbers to authenticated;
grant select, insert, update, delete on public.barber_services to authenticated;
grant select, insert, update, delete on public.working_hours to authenticated;
grant select, insert, update, delete on public.time_off to authenticated;
grant select, insert, update, delete on public.plans to authenticated;
grant select, insert, update, delete on public.plan_services to authenticated;

-- Só leitura: escrita apenas pelas funções (RPC) e pelo webhook.
grant select on public.appointments to authenticated;
grant select on public.appointment_services to authenticated;
grant select on public.subscriptions to authenticated;
grant select on public.subscription_usage to authenticated;
grant select on public.payments to authenticated;
grant select on public.notification_log to authenticated;

grant select, insert, update, delete on public.push_tokens to authenticated;
-- webhook_events: nenhuma permissão para o app. Só service_role.

-- =====================================================================
-- RLS em TODAS as tabelas
-- =====================================================================
alter table public.shop_settings enable row level security;
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.consents enable row level security;
alter table public.services enable row level security;
alter table public.barbers enable row level security;
alter table public.barber_services enable row level security;
alter table public.working_hours enable row level security;
alter table public.time_off enable row level security;
alter table public.plans enable row level security;
alter table public.plan_services enable row level security;
alter table public.subscriptions enable row level security;
alter table public.appointments enable row level security;
alter table public.appointment_services enable row level security;
alter table public.subscription_usage enable row level security;
alter table public.payments enable row level security;
alter table public.webhook_events enable row level security;
alter table public.push_tokens enable row level security;
alter table public.notification_log enable row level security;

-- ---------- shop_settings ----------
create policy "configuracoes: qualquer logado le" on public.shop_settings
  for select to authenticated using (true);
create policy "configuracoes: so admin altera" on public.shop_settings
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------- profiles ----------
create policy "perfil: dono, admin ou barbeiro do cliente le" on public.profiles
  for select to authenticated using (
    id = (select auth.uid())
    or public.is_admin()
    or (
      public.is_barber()
      and exists (
        select 1 from public.appointments a
        where a.client_id = profiles.id
          and a.barber_id = public.current_barber_id()
      )
    )
  );
create policy "perfil: dono altera o proprio" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));
create policy "perfil: admin altera" on public.profiles
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------- user_roles ----------
create policy "papel: dono le o proprio, admin le todos" on public.user_roles
  for select to authenticated using (user_id = (select auth.uid()) or public.is_admin());
create policy "papel: so admin cria" on public.user_roles
  for insert to authenticated with check (public.is_admin());
create policy "papel: so admin altera" on public.user_roles
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "papel: so admin apaga" on public.user_roles
  for delete to authenticated using (public.is_admin());

-- ---------- consents ----------
create policy "consentimento: dono le, admin le" on public.consents
  for select to authenticated using (user_id = (select auth.uid()) or public.is_admin());
create policy "consentimento: dono registra o proprio" on public.consents
  for insert to authenticated with check (user_id = (select auth.uid()));

-- ---------- services ----------
create policy "servicos: logado le ativos, admin le todos" on public.services
  for select to authenticated using (active or public.is_admin());
create policy "servicos: so admin cria" on public.services
  for insert to authenticated with check (public.is_admin());
create policy "servicos: so admin altera" on public.services
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "servicos: so admin apaga" on public.services
  for delete to authenticated using (public.is_admin());

-- ---------- barbers ----------
create policy "barbeiros: logado le ativos, admin le todos, barbeiro le o proprio" on public.barbers
  for select to authenticated using (
    active or public.is_admin() or user_id = (select auth.uid())
  );
create policy "barbeiros: so admin cria" on public.barbers
  for insert to authenticated with check (public.is_admin());
create policy "barbeiros: so admin altera" on public.barbers
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "barbeiros: so admin apaga" on public.barbers
  for delete to authenticated using (public.is_admin());

-- ---------- barber_services ----------
create policy "servicos do barbeiro: logado le" on public.barber_services
  for select to authenticated using (true);
create policy "servicos do barbeiro: so admin cria" on public.barber_services
  for insert to authenticated with check (public.is_admin());
create policy "servicos do barbeiro: so admin altera" on public.barber_services
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "servicos do barbeiro: so admin apaga" on public.barber_services
  for delete to authenticated using (public.is_admin());

-- ---------- working_hours ----------
create policy "expediente: logado le" on public.working_hours
  for select to authenticated using (true);
create policy "expediente: so admin cria" on public.working_hours
  for insert to authenticated with check (public.is_admin());
create policy "expediente: so admin altera" on public.working_hours
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "expediente: so admin apaga" on public.working_hours
  for delete to authenticated using (public.is_admin());

-- ---------- time_off ----------
-- Barbeiro vê e gerencia só os próprios bloqueios (e vê os da barbearia toda).
create policy "bloqueios: admin le todos, barbeiro le os seus e os gerais" on public.time_off
  for select to authenticated using (
    public.is_admin()
    or barber_id = public.current_barber_id()
    or (barber_id is null and public.is_barber())
  );
create policy "bloqueios: admin cria qualquer, barbeiro cria o seu" on public.time_off
  for insert to authenticated with check (
    public.is_admin() or barber_id = public.current_barber_id()
  );
create policy "bloqueios: admin altera qualquer, barbeiro altera o seu" on public.time_off
  for update to authenticated
  using (public.is_admin() or barber_id = public.current_barber_id())
  with check (public.is_admin() or barber_id = public.current_barber_id());
create policy "bloqueios: admin apaga qualquer, barbeiro apaga o seu" on public.time_off
  for delete to authenticated using (
    public.is_admin() or barber_id = public.current_barber_id()
  );

-- ---------- plans / plan_services ----------
create policy "planos: logado le ativos, admin le todos" on public.plans
  for select to authenticated using (active or public.is_admin());
create policy "planos: so admin cria" on public.plans
  for insert to authenticated with check (public.is_admin());
create policy "planos: so admin altera" on public.plans
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "planos: so admin apaga" on public.plans
  for delete to authenticated using (public.is_admin());

create policy "servicos do plano: logado le" on public.plan_services
  for select to authenticated using (true);
create policy "servicos do plano: so admin cria" on public.plan_services
  for insert to authenticated with check (public.is_admin());
create policy "servicos do plano: so admin altera" on public.plan_services
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "servicos do plano: so admin apaga" on public.plan_services
  for delete to authenticated using (public.is_admin());

-- ---------- subscriptions (somente leitura; status só muda pelo webhook) ----------
create policy "assinaturas: dono le a propria, admin le todas" on public.subscriptions
  for select to authenticated using (client_id = (select auth.uid()) or public.is_admin());

-- ---------- appointments (somente leitura; escrita só pelas funções RPC) ----------
create policy "agendamentos: cliente le os seus, barbeiro a propria agenda, admin tudo"
  on public.appointments
  for select to authenticated using (
    client_id = (select auth.uid())
    or public.is_admin()
    or barber_id = public.current_barber_id()
  );

-- Vale a regra do agendamento "pai": a subconsulta também passa pelo RLS.
create policy "servicos do agendamento: quem ve o agendamento ve os servicos"
  on public.appointment_services
  for select to authenticated using (
    exists (select 1 from public.appointments a where a.id = appointment_id)
  );

create policy "uso do plano: quem ve a assinatura ve o uso" on public.subscription_usage
  for select to authenticated using (
    exists (select 1 from public.subscriptions s where s.id = subscription_id)
  );

-- ---------- payments ----------
create policy "pagamentos: dono le os seus, admin le todos" on public.payments
  for select to authenticated using (client_id = (select auth.uid()) or public.is_admin());

-- ---------- webhook_events ----------
-- Sem nenhuma política: ninguém pelo app. Só a Edge Function (service_role).

-- ---------- push_tokens ----------
create policy "push: dono le os seus" on public.push_tokens
  for select to authenticated using (user_id = (select auth.uid()));
create policy "push: dono cria o seu" on public.push_tokens
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "push: dono altera o seu" on public.push_tokens
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy "push: dono apaga o seu" on public.push_tokens
  for delete to authenticated using (user_id = (select auth.uid()));

-- ---------- notification_log ----------
create policy "notificacoes: dono le as suas, admin le todas" on public.notification_log
  for select to authenticated using (user_id = (select auth.uid()) or public.is_admin());

-- =====================================================================
-- Permissão de execução das funções
-- Por padrão o Postgres deixa qualquer um executar funções: aqui tiramos isso.
-- =====================================================================
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on all functions in schema public to service_role;

grant execute on function public.is_admin() to authenticated;
grant execute on function public.is_barber() to authenticated;
grant execute on function public.current_barber_id() to authenticated;
