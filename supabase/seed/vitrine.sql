-- =====================================================================
-- Dados de VITRINE da marca demo ("Navalha & Co."): configurações,
-- serviços, barbeiros, expediente e planos.
--
-- NÃO cria nenhuma conta nem senha. Por isso é seguro rodar no projeto
-- Supabase da DEMO do portfólio (cole no SQL Editor do painel).
-- Nunca rode no banco de uma barbearia de verdade: liga o modo demonstração
-- (qualquer visitante pode entrar como admin de demonstração) e os dados da
-- barbearia real seriam trocados pelos da vitrine todo dia.
--
-- Os dados em si ficam na função public.restaurar_demo()
-- (migration 20261204000100_admin_demonstracao.sql), que também roda todo dia
-- para desfazer o que os visitantes mudaram.
--
-- As contas de teste (com senha conhecida) ficam em contas-locais.sql,
-- que só roda no Supabase LOCAL.
-- =====================================================================

update public.shop_settings set demo_mode = true;
select public.restaurar_demo();
