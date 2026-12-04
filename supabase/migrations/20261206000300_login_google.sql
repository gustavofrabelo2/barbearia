-- =====================================================================
-- 14. Login com Google (fase D5)
--
-- Quem entra pelo Google não passa pelo formulário de cadastro (sem a caixa
-- "li e aceito os termos"). O botão "Continuar com Google" mostra o aviso
-- "Ao continuar, você aceita os termos de uso e a política de privacidade";
-- por isso o aceite é registrado para contas vindas do Google.
-- O nome vem do Google em "full_name" (ou "name").
-- Marketing continua desligado por padrão (LGPD).
-- =====================================================================

create or replace function public._handle_new_user()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_google boolean := coalesce(new.raw_app_meta_data ->> 'provider', '') = 'google';
  v_aceitou boolean;
begin
  v_aceitou := coalesce(v_meta ->> 'accepted_terms', '') = 'true' or v_google;

  insert into public.profiles (id, full_name, phone, email)
  values (
    new.id,
    left(coalesce(nullif(v_meta ->> 'full_name', ''), v_meta ->> 'name', ''), 120),
    nullif(left(coalesce(v_meta ->> 'phone', ''), 20), ''),
    new.email
  );

  insert into public.user_roles (user_id, role) values (new.id, 'cliente');

  insert into public.consents (user_id, kind, granted) values
    (new.id, 'termos', v_aceitou),
    (new.id, 'privacidade', v_aceitou),
    -- Marketing é opcional e começa desligado
    (new.id, 'marketing', coalesce(v_meta ->> 'marketing_opt_in', '') = 'true');

  return new;
end;
$$;
