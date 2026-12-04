-- =====================================================================
-- 13. Relatórios do admin (fase D4)
--
-- admin_relatorio(de, ate): números de um período (datas no fuso da barbearia).
--  - totais: concluídos, faltas, cancelados, ainda agendados, faturamento
--    realizado (só concluídos) e previsto (agendados), ticket médio e
--    comparecimento (concluídos / (concluídos + faltas)).
--  - por barbeiro, por serviço e por dia.
-- Só lê. Mesma regra de privacidade do painel: o admin real vê tudo; o admin
-- de demonstração só enxerga agendamentos de visitantes.
-- =====================================================================

create or replace function public.admin_relatorio(p_de date, p_ate date)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_tz text;
  v_real boolean;
begin
  if not public.is_admin() then
    raise exception 'SEM_PERMISSAO';
  end if;
  if p_de is null or p_ate is null or p_ate < p_de or p_ate - p_de > 366 then
    raise exception 'PERIODO_INVALIDO';
  end if;
  v_real := public.is_admin_real();
  select timezone into v_tz from public.shop_settings limit 1;

  return (
    with ags as (
      select a.*, (a.starts_at at time zone v_tz)::date as dia
      from public.appointments a
      where (a.starts_at at time zone v_tz)::date between p_de and p_ate
        and (v_real or public._agendamento_de_demo(a.client_id, a.created_by))
    ),
    totais as (
      select
        count(*) filter (where status = 'concluido') as concluidos,
        count(*) filter (where status = 'falta') as faltas,
        count(*) filter (where status = 'cancelado') as cancelados,
        count(*) filter (where status = 'agendado') as agendados,
        coalesce(sum(total_price_cents) filter (where status = 'concluido'), 0) as faturamento,
        coalesce(sum(total_price_cents) filter (where status = 'agendado'), 0) as previsto
      from ags
    )
    select jsonb_build_object(
      'concluidos', t.concluidos,
      'faltas', t.faltas,
      'cancelados', t.cancelados,
      'agendados', t.agendados,
      'faturamento_cents', t.faturamento,
      'previsto_cents', t.previsto,
      'ticket_medio_cents', case when t.concluidos = 0 then null else round(t.faturamento::numeric / t.concluidos) end,
      'comparecimento', case
        when t.concluidos + t.faltas = 0 then null
        else round(100.0 * t.concluidos / (t.concluidos + t.faltas), 1)
      end,
      'por_barbeiro', coalesce((
        select jsonb_agg(x order by x.faturamento_cents desc, x.concluidos desc, x.nome)
        from (
          select b.display_name as nome,
                 count(*) filter (where g.status = 'concluido') as concluidos,
                 count(*) filter (where g.status = 'falta') as faltas,
                 count(*) filter (where g.status = 'cancelado') as cancelados,
                 coalesce(sum(g.total_price_cents) filter (where g.status = 'concluido'), 0) as faturamento_cents
          from ags g join public.barbers b on b.id = g.barber_id
          group by b.id, b.display_name
        ) x
      ), '[]'::jsonb),
      'por_servico', coalesce((
        select jsonb_agg(x order by x.quantidade desc, x.nome)
        from (
          select s.service_name as nome,
                 count(*) as quantidade,
                 coalesce(sum(s.price_cents) filter (where not s.covered_by_plan), 0) as faturamento_cents
          from ags g join public.appointment_services s on s.appointment_id = g.id
          where g.status = 'concluido'
          group by s.service_name
        ) x
      ), '[]'::jsonb),
      'por_dia', coalesce((
        select jsonb_agg(x order by x.dia)
        from (
          select g.dia,
                 count(*) filter (where g.status = 'concluido') as concluidos,
                 coalesce(sum(g.total_price_cents) filter (where g.status = 'concluido'), 0) as faturamento_cents
          from ags g
          group by g.dia
        ) x
      ), '[]'::jsonb)
    )
    from totais t
  );
end;
$$;

revoke execute on function public.admin_relatorio(date, date) from public, anon;
grant execute on function public.admin_relatorio(date, date) to authenticated, service_role;
