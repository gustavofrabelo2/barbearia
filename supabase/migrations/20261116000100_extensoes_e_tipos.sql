-- =====================================================================
-- 01. Extensões e tipos
-- =====================================================================

create schema if not exists extensions;

-- btree_gist permite a "exclusion constraint" que impede dois agendamentos
-- no mesmo horário para o mesmo barbeiro (regra garantida pelo banco).
create extension if not exists btree_gist with schema extensions;
create extension if not exists pgcrypto with schema extensions;

-- Papel do usuário no app.
create type public.app_role as enum ('cliente', 'barbeiro', 'admin');

create type public.appointment_status as enum ('agendado', 'concluido', 'falta', 'cancelado');

-- pendente: aguardando o primeiro pagamento (ainda NÃO dá direito a nada)
-- ativa: pagamento confirmado pelo webhook
-- inadimplente: cobrança vencida
create type public.subscription_status as enum (
  'pendente', 'ativa', 'inadimplente', 'cancelada', 'expirada'
);

create type public.payment_status as enum (
  'pendente', 'confirmado', 'atrasado', 'recusado', 'estornado', 'cancelado'
);

-- Periodicidade do plano (equivale aos ciclos do Asaas).
create type public.plan_interval as enum ('semanal', 'mensal', 'trimestral', 'semestral', 'anual');

create type public.notification_status as enum (
  'pendente', 'enviado', 'falhou', 'sem_token', 'ignorado'
);
