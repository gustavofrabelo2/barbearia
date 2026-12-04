-- =====================================================================
-- Login com Google (D5): perfil e consentimentos de quem entra pelo Google.
-- =====================================================================
begin;

insert into auth.users (email, raw_app_meta_data, raw_user_meta_data)
values ('google10@t.dev', '{"provider": "google", "providers": ["google"]}',
        '{"name": "Fulano do Google", "email": "google10@t.dev"}');

select tests.ok(
  (select full_name from public.profiles where id = tests.uid('google10@t.dev')) = 'Fulano do Google',
  'perfil do Google pega o nome do campo name'
);
select tests.ok(
  (select role from public.user_roles where user_id = tests.uid('google10@t.dev')) = 'cliente',
  'conta do Google nasce como cliente'
);
select tests.ok(
  (select granted from public.consents where user_id = tests.uid('google10@t.dev') and kind = 'termos'),
  'aceite dos termos registrado para conta do Google'
);
select tests.ok(
  not (select granted from public.consents where user_id = tests.uid('google10@t.dev') and kind = 'marketing'),
  'marketing continua desligado para conta do Google'
);

-- Cadastro por e-mail sem marcar os termos continua registrando "não aceitou".
insert into auth.users (email, raw_user_meta_data) values ('email10@t.dev', '{"full_name": "Pessoa Email"}');
select tests.ok(
  not (select granted from public.consents where user_id = tests.uid('email10@t.dev') and kind = 'termos'),
  'cadastro por e-mail sem aceite continua sem aceite'
);
select tests.ok(
  (select full_name from public.profiles where id = tests.uid('email10@t.dev')) = 'Pessoa Email',
  'cadastro por e-mail continua usando full_name'
);

rollback;
