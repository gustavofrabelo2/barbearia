-- =====================================================================
-- 06. Tarefas agendadas (pg_cron)
--
-- A cada 5 minutos o banco chama a Edge Function send-reminders, que enfileira
-- e envia os lembretes de agendamento.
--
-- Para funcionar em produção, grave dois segredos no Vault do Supabase
-- (SQL Editor do painel), uma única vez por barbearia:
--
--   select vault.create_secret('https://SEU-PROJETO.supabase.co', 'project_url');
--   select vault.create_secret('MESMO_VALOR_DO_SECRET_CRON_SECRET', 'cron_secret');
--
-- Os segredos ficam criptografados no banco e nunca vão para o Git nem para o app.
-- Sem eles, a função abaixo simplesmente não faz nada.
-- =====================================================================

create or replace function public._invocar_funcao_agendada(p_nome text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_url text;
  v_segredo text;
begin
  -- Ambientes sem Vault ou sem pg_net (ex.: banco de teste): não faz nada.
  if to_regclass('vault.decrypted_secrets') is null
     or not exists (
       select 1 from pg_catalog.pg_proc p
       join pg_catalog.pg_namespace n on n.oid = p.pronamespace
       where n.nspname = 'net' and p.proname = 'http_post'
     ) then
    return;
  end if;

  execute 'select decrypted_secret from vault.decrypted_secrets where name = $1'
    into v_url using 'project_url';
  execute 'select decrypted_secret from vault.decrypted_secrets where name = $1'
    into v_segredo using 'cron_secret';

  if v_url is null or v_segredo is null then
    return;
  end if;

  execute 'select net.http_post(url := $1, headers := $2, body := $3)'
    using
      v_url || '/functions/v1/' || p_nome,
      jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', v_segredo),
      '{}'::jsonb;
end;
$$;

revoke execute on function public._invocar_funcao_agendada(text) from public, anon, authenticated;

do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    if exists (select 1 from pg_available_extensions where name = 'pg_net') then
      create extension if not exists pg_net;
    end if;
    perform cron.schedule(
      'enviar-lembretes',
      '*/5 * * * *',
      $cron$select public._invocar_funcao_agendada('send-reminders')$cron$
    );
  end if;
end;
$$;
