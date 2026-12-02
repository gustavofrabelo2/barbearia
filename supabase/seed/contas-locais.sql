-- =====================================================================
-- Contas de teste da marca demo — SÓ PARA O SUPABASE LOCAL (npm run db:reset).
--
-- PERIGO: cria contas com senha conhecida e escrita neste repositório.
-- NUNCA rode este arquivo num banco na nuvem (nem na demo do portfólio):
-- qualquer pessoa que ler o código entraria como dono.
-- Roda depois de vitrine.sql (ordem definida em supabase/config.toml).
--
-- Contas de teste (senha de todas: Demo@12345)
--   admin@demo.barbearia.app     -> dono (admin)
--   barbeiro@demo.barbearia.app  -> barbeiro (Rafael)
--   cliente@demo.barbearia.app   -> cliente
-- =====================================================================

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change, email_change_token_new
)
select
  '00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated', u.email,
  extensions.crypt('Demo@12345', extensions.gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  jsonb_build_object('full_name', u.nome, 'phone', u.telefone, 'accepted_terms', 'true'),
  now(), now(), '', '', '', ''
from (values
  ('10000000-0000-0000-0000-000000000001'::uuid, 'admin@demo.barbearia.app', 'Samuel Dono', '11999990001'),
  ('10000000-0000-0000-0000-000000000002'::uuid, 'barbeiro@demo.barbearia.app', 'Rafael Barbeiro', '11999990002'),
  ('10000000-0000-0000-0000-000000000003'::uuid, 'cliente@demo.barbearia.app', 'Cliente Demonstração', '11999990003')
) as u (id, email, nome, telefone);

insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), u.id, u.id::text,
  jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
  'email', now(), now(), now()
from auth.users u
where u.email like '%@demo.barbearia.app';

-- O gatilho já criou perfil e papel "cliente"; aqui ajustamos os papéis.
update public.user_roles set role = 'admin' where user_id = '10000000-0000-0000-0000-000000000001';
update public.user_roles set role = 'barbeiro' where user_id = '10000000-0000-0000-0000-000000000002';

-- Vincula o barbeiro Rafael (criado em vitrine.sql) à conta de barbeiro.
update public.barbers set user_id = '10000000-0000-0000-0000-000000000002'
where id = '30000000-0000-0000-0000-000000000001';
