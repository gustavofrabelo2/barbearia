-- =====================================================================
-- 02. Tabelas
-- Datas sempre em timestamptz (guardadas em UTC, exibidas no fuso da barbearia).
-- Valores em centavos (inteiro) para nunca ter erro de arredondamento.
-- =====================================================================

-- ---------- Configurações da barbearia (uma única linha) ----------
create table public.shop_settings (
  id boolean primary key default true check (id),
  shop_name text not null default 'Barbearia',
  timezone text not null default 'America/Sao_Paulo',
  -- Horário de funcionamento exibido ao cliente: {"1":[["09:00","19:00"]], ...} (0 = domingo)
  business_hours jsonb not null default '{}'::jsonb,
  -- Intervalo entre horários oferecidos (grade), em minutos
  slot_interval_min integer not null default 30 check (slot_interval_min between 5 and 240),
  -- Antecedência mínima para o cliente agendar
  min_booking_notice_min integer not null default 60 check (min_booking_notice_min >= 0),
  -- Antecedência mínima para o cliente cancelar/remarcar
  min_cancel_notice_min integer not null default 120 check (min_cancel_notice_min >= 0),
  -- Até quantos dias à frente dá para agendar
  max_booking_days_ahead integer not null default 30 check (max_booking_days_ahead between 1 and 365),
  -- Lembretes: horas antes do horário
  reminder_hours integer[] not null default '{24,2}',
  -- Política de faltas (texto exibido ao cliente)
  no_show_policy text not null default '',
  updated_at timestamptz not null default now()
);

-- ---------- Perfil do usuário (LGPD: só nome, telefone e e-mail) ----------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  phone text,
  email text,
  avatar_url text,
  -- Código do cliente no Asaas (não é dado de cartão). Só Edge Functions alteram.
  asaas_customer_id text unique,
  -- Preferência: receber lembretes de agendamento
  notif_reminders boolean not null default true,
  -- Espelho do último consentimento de marketing (a fonte da verdade é a tabela consents)
  marketing_opt_in boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- Papel do usuário ----------
-- Fica em tabela separada do perfil de propósito: o usuário edita o próprio perfil,
-- mas NUNCA o próprio papel. Só admin/service_role escrevem aqui.
create table public.user_roles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role public.app_role not null default 'cliente',
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);

-- ---------- Consentimentos (histórico; nunca é alterado nem apagado pelo usuário) ----------
create table public.consents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('marketing', 'termos', 'privacidade')),
  granted boolean not null,
  created_at timestamptz not null default now()
);
create index consents_user_idx on public.consents (user_id, kind, created_at desc);

-- ---------- Serviços ----------
create table public.services (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  duration_min integer not null check (duration_min between 5 and 480),
  price_cents integer not null check (price_cents >= 0),
  photo_url text,
  active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- Barbeiros ----------
create table public.barbers (
  id uuid primary key default gen_random_uuid(),
  -- Usuário do app vinculado (pode ficar vazio se o barbeiro não usa o app)
  user_id uuid unique references auth.users (id) on delete set null,
  display_name text not null,
  bio text not null default '',
  avatar_url text,
  active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Quais serviços cada barbeiro faz
create table public.barber_services (
  barber_id uuid not null references public.barbers (id) on delete cascade,
  service_id uuid not null references public.services (id) on delete cascade,
  primary key (barber_id, service_id)
);

-- Expediente semanal. Mais de uma linha por dia = intervalos (ex.: manhã e tarde).
create table public.working_hours (
  id uuid primary key default gen_random_uuid(),
  barber_id uuid not null references public.barbers (id) on delete cascade,
  weekday smallint not null check (weekday between 0 and 6), -- 0 = domingo
  start_time time not null,
  end_time time not null,
  check (start_time < end_time)
);
create index working_hours_barber_idx on public.working_hours (barber_id, weekday);

-- Bloqueios: folga, almoço, feriado. barber_id vazio = vale para a barbearia toda.
create table public.time_off (
  id uuid primary key default gen_random_uuid(),
  barber_id uuid references public.barbers (id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  reason text not null default '',
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  check (starts_at < ends_at)
);
create index time_off_periodo_idx on public.time_off (barber_id, starts_at, ends_at);

-- ---------- Planos de assinatura ----------
create table public.plans (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  price_cents integer not null check (price_cents > 0),
  billing_interval public.plan_interval not null default 'mensal',
  -- Quantos serviços o plano cobre por ciclo. Vazio = ilimitado.
  services_per_cycle integer check (services_per_cycle is null or services_per_cycle > 0),
  -- Regras de cancelamento mostradas ANTES de assinar (obrigatório)
  cancellation_rules text not null,
  active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Serviços cobertos pelo plano. Sem nenhuma linha = cobre todos os serviços.
create table public.plan_services (
  plan_id uuid not null references public.plans (id) on delete cascade,
  service_id uuid not null references public.services (id) on delete cascade,
  primary key (plan_id, service_id)
);

-- ---------- Assinaturas ----------
-- O status só é alterado pelo webhook do Asaas (Edge Function com service_role).
create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  -- on delete set null: ao excluir a conta, o histórico financeiro fica anônimo
  client_id uuid references public.profiles (id) on delete set null,
  plan_id uuid not null references public.plans (id) on delete restrict,
  status public.subscription_status not null default 'pendente',
  asaas_subscription_id text unique,
  -- Link do checkout do Asaas (onde o cartão é digitado; nunca no app)
  checkout_url text,
  current_period_start date,
  current_period_end date,
  next_due_date date,
  cancelled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index subscriptions_client_idx on public.subscriptions (client_id);
-- No máximo uma assinatura "viva" por cliente
create unique index subscriptions_uma_viva_por_cliente
  on public.subscriptions (client_id)
  where status in ('pendente', 'ativa', 'inadimplente');

-- ---------- Agendamentos ----------
create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references public.profiles (id) on delete set null,
  -- Encaixe para quem não tem conta no app
  guest_name text,
  barber_id uuid not null references public.barbers (id) on delete restrict,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status public.appointment_status not null default 'agendado',
  total_duration_min integer not null check (total_duration_min > 0),
  -- Valor a pagar na barbearia (serviços cobertos pelo plano entram como 0)
  total_price_cents integer not null check (total_price_cents >= 0),
  subscription_id uuid references public.subscriptions (id) on delete set null,
  notes text not null default '',
  created_by uuid references auth.users (id) on delete set null,
  cancelled_at timestamptz,
  cancelled_by uuid references auth.users (id) on delete set null,
  cancel_reason text,
  -- Horas de antecedência cujos lembretes já foram enfileirados (ex.: {24,2})
  reminders_sent integer[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (starts_at < ends_at),

  -- REGRA CRÍTICA: o banco recusa dois agendamentos sobrepostos para o mesmo barbeiro.
  -- Vale mesmo que o app tenha bug ou que dois clientes confirmem no mesmo segundo.
  constraint appointments_sem_conflito exclude using gist (
    barber_id with =,
    tstzrange(starts_at, ends_at, '[)') with &&
  ) where (status <> 'cancelado')
);
create index appointments_client_idx on public.appointments (client_id, starts_at desc);
create index appointments_barber_idx on public.appointments (barber_id, starts_at);
create index appointments_inicio_idx on public.appointments (starts_at) where status = 'agendado';

-- Serviços de cada agendamento (com nome/preço "congelados" no momento da marcação)
create table public.appointment_services (
  appointment_id uuid not null references public.appointments (id) on delete cascade,
  service_id uuid not null references public.services (id) on delete restrict,
  service_name text not null,
  duration_min integer not null,
  price_cents integer not null,
  covered_by_plan boolean not null default false,
  primary key (appointment_id, service_id)
);

-- Uso do plano: quantos serviços cada agendamento consumiu do ciclo
create table public.subscription_usage (
  id uuid primary key default gen_random_uuid(),
  subscription_id uuid not null references public.subscriptions (id) on delete cascade,
  appointment_id uuid not null unique references public.appointments (id) on delete cascade,
  period_start date not null,
  services_count integer not null check (services_count > 0),
  created_at timestamptz not null default now()
);
create index subscription_usage_ciclo_idx on public.subscription_usage (subscription_id, period_start);

-- ---------- Pagamentos (espelho do Asaas; nunca guarda dado de cartão) ----------
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references public.profiles (id) on delete set null,
  subscription_id uuid references public.subscriptions (id) on delete set null,
  appointment_id uuid references public.appointments (id) on delete set null,
  asaas_payment_id text not null unique,
  status public.payment_status not null default 'pendente',
  value_cents integer not null check (value_cents >= 0),
  -- BOLETO, CREDIT_CARD, PIX... (só o tipo, nunca número de cartão)
  billing_type text,
  due_date date,
  paid_at timestamptz,
  invoice_url text,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index payments_client_idx on public.payments (client_id, created_at desc);
create index payments_subscription_idx on public.payments (subscription_id);

-- ---------- Eventos de webhook (idempotência) ----------
-- A chave primária é o ID do evento do Asaas: evento repetido não entra duas vezes.
create table public.webhook_events (
  id text primary key,
  event_type text not null,
  payload jsonb not null,
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  error text
);

-- ---------- Push ----------
create table public.push_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  token text not null unique,
  platform text not null check (platform in ('ios', 'android')),
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);
create index push_tokens_user_idx on public.push_tokens (user_id);

-- Fila + histórico de notificações. As funções do banco só enfileiram ('pendente');
-- quem envia de fato é a Edge Function send-push.
create table public.notification_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  appointment_id uuid references public.appointments (id) on delete set null,
  kind text not null check (
    kind in ('confirmacao', 'lembrete', 'cancelamento', 'remarcacao', 'cobranca_pendente', 'marketing')
  ),
  -- Dados para montar o texto (ex.: horário, horas de antecedência)
  data jsonb not null default '{}'::jsonb,
  title text,
  body text,
  status public.notification_status not null default 'pendente',
  error text,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);
create index notification_log_pendentes_idx on public.notification_log (created_at) where status = 'pendente';
create index notification_log_user_idx on public.notification_log (user_id, created_at desc);
