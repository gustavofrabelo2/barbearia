-- =====================================================================
-- Área do admin: salvar um barbeiro de uma vez só.
--
-- Nome, bio, ativo, quais serviços ele faz e o expediente semanal são
-- gravados juntos, numa transação: ou salva tudo, ou nada. Assim o barbeiro
-- nunca fica "pela metade" (ex.: sem expediente porque a segunda parte falhou).
--
-- p_expediente: lista JSON [{ "dia": 2, "inicio": "09:00", "fim": "12:00" }, ...]
-- (dia 0 = domingo). Vários intervalos no mesmo dia = manhã e tarde.
--
-- Erros (traduzidos no site): SEM_PERMISSAO, NOME_OBRIGATORIO,
-- BARBEIRO_INVALIDO, EXPEDIENTE_INVALIDO, EXPEDIENTE_SOBREPOSTO.
-- =====================================================================

create or replace function public.admin_salvar_barbeiro(
  p_id uuid,
  p_nome text,
  p_bio text,
  p_ativo boolean,
  p_servicos uuid[],
  p_expediente jsonb
)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_id uuid;
begin
  if not public.is_admin() then
    raise exception 'SEM_PERMISSAO';
  end if;
  if coalesce(btrim(p_nome), '') = '' then
    raise exception 'NOME_OBRIGATORIO';
  end if;
  if jsonb_typeof(coalesce(p_expediente, '[]'::jsonb)) <> 'array' then
    raise exception 'EXPEDIENTE_INVALIDO';
  end if;

  if p_id is null then
    insert into public.barbers (display_name, bio, active)
    values (btrim(p_nome), coalesce(btrim(p_bio), ''), coalesce(p_ativo, true))
    returning id into v_id;
  else
    update public.barbers
    set display_name = btrim(p_nome), bio = coalesce(btrim(p_bio), ''), active = coalesce(p_ativo, true)
    where id = p_id
    returning id into v_id;
    if v_id is null then
      raise exception 'BARBEIRO_INVALIDO';
    end if;
  end if;

  -- Serviços: troca a lista inteira. Ids que não existem são ignorados.
  delete from public.barber_services where barber_id = v_id;
  insert into public.barber_services (barber_id, service_id)
  select v_id, s.id from public.services s where s.id = any (coalesce(p_servicos, '{}'));

  -- Expediente: troca a semana inteira.
  delete from public.working_hours where barber_id = v_id;
  begin
    insert into public.working_hours (barber_id, weekday, start_time, end_time)
    select v_id, (e ->> 'dia')::smallint, (e ->> 'inicio')::time, (e ->> 'fim')::time
    from jsonb_array_elements(coalesce(p_expediente, '[]'::jsonb)) e;
  exception
    when check_violation or not_null_violation or invalid_text_representation
      or invalid_datetime_format or datetime_field_overflow or numeric_value_out_of_range then
      raise exception 'EXPEDIENTE_INVALIDO';
  end;

  if exists (
    select 1
    from public.working_hours a
    join public.working_hours b
      on b.barber_id = a.barber_id and b.weekday = a.weekday and b.id <> a.id
     and a.start_time < b.end_time and b.start_time < a.end_time
    where a.barber_id = v_id
  ) then
    raise exception 'EXPEDIENTE_SOBREPOSTO';
  end if;

  return v_id;
end;
$$;

revoke execute on function public.admin_salvar_barbeiro(uuid, text, text, boolean, uuid[], jsonb)
  from public, anon, authenticated;
grant execute on function public.admin_salvar_barbeiro(uuid, text, text, boolean, uuid[], jsonb)
  to authenticated, service_role;
