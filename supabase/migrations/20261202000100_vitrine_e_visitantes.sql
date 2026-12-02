-- =====================================================================
-- 07. Vitrine pública e contas de visitante
--
-- 1) Quem NÃO está logado pode ver os serviços ativos (nome, descrição,
--    preço, duração) na página pública do site. Só leitura e só os ativos.
--    Horários disponíveis e todo o resto continuam exigindo login.
--
-- 2) Contas de visitante (login anônimo do Supabase, usado na demo do
--    portfólio): uma limpeza diária apaga as que têm mais de 7 dias.
--    Em barbearia de verdade o login anônimo fica DESLIGADO no painel,
--    então não existe conta anônima e a limpeza não faz nada.
-- =====================================================================

-- ---------- 1. Serviços visíveis para visitantes ----------
grant select on public.services to anon;

create policy "servicos: visitante sem login le ativos" on public.services
  for select to anon using (active);

-- ---------- 2. Limpeza das contas de visitante ----------
create or replace function public.limpar_visitantes_antigos()
returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  v_usuario record;
  v_total integer := 0;
begin
  for v_usuario in
    select id from auth.users
    where is_anonymous and created_at < now() - interval '7 days'
  loop
    -- Mesmo cuidado da exclusão de conta: libera os horários futuros.
    perform public.preparar_exclusao_conta(v_usuario.id);
    delete from auth.users where id = v_usuario.id;
    v_total := v_total + 1;
  end loop;
  return v_total;
end;
$$;

revoke execute on function public.limpar_visitantes_antigos() from public, anon, authenticated;
grant execute on function public.limpar_visitantes_antigos() to service_role;

do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    -- Todo dia às 4h (UTC), horário de pouco movimento.
    perform cron.schedule(
      'limpar-visitantes',
      '0 4 * * *',
      $cron$select public.limpar_visitantes_antigos()$cron$
    );
  end if;
end;
$$;
