-- =====================================================================
-- 11. Fotos de serviços e barbeiros (Supabase Storage)
--
-- - Pasta pública "fotos": qualquer pessoa VÊ as fotos (são da vitrine),
--   só o admin ENVIA. Até 1 MB por arquivo, só JPG, PNG ou WebP.
-- - services.photo_url e barbers.avatar_url guardam só o CAMINHO dentro da
--   pasta (ex.: servicos/<id>/<arquivo>.webp), nunca um link de fora. Assim
--   ninguém aponta a vitrine para uma imagem hospedada em outro site.
-- - Admin de demonstração (recrutadores): no máximo 20 fotos por visitante e
--   100 fotos por dia somando todos os visitantes, para ninguém lotar o
--   armazenamento. A restauração diária tira as fotos da vitrine.
-- =====================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', true, 1048576, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Só caminhos da própria pasta de fotos.
alter table public.services
  add constraint services_photo_url_caminho
  check (photo_url is null or photo_url ~ '^servicos/[A-Za-z0-9-]+/[A-Za-z0-9_-]+\.(webp|jpg|png)$');
alter table public.barbers
  add constraint barbers_avatar_url_caminho
  check (avatar_url is null or avatar_url ~ '^barbeiros/[A-Za-z0-9-]+/[A-Za-z0-9_-]+\.(webp|jpg|png)$');

-- Pode enviar foto agora? (admin real sempre; admin demo dentro dos limites)
create or replace function public._pode_subir_foto()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce(
    public.is_admin_real()
    or (
      public.is_admin_demo()
      and (
        select count(*) from storage.objects o
        where o.bucket_id = 'fotos' and o.owner_id = auth.uid()::text
      ) < 20
      and (
        select count(*) from storage.objects o
        join auth.users u on u.id::text = o.owner_id
        where o.bucket_id = 'fotos' and u.is_anonymous and o.created_at > now() - interval '1 day'
      ) < 100
    ),
    false
  );
$$;
revoke execute on function public._pode_subir_foto() from public, anon;
grant execute on function public._pode_subir_foto() to authenticated, service_role;

create policy "fotos: admin envia" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'fotos'
    and (storage.foldername(name))[1] in ('servicos', 'barbeiros')
    and public._pode_subir_foto()
  );

-- Necessária para apagar (o Storage lê a linha antes de apagar).
create policy "fotos: admin lista" on storage.objects
  for select to authenticated using (bucket_id = 'fotos' and public.is_admin());

-- Admin real apaga qualquer foto; o de demonstração, só as que ele mesmo enviou.
create policy "fotos: admin apaga" on storage.objects
  for delete to authenticated using (
    bucket_id = 'fotos'
    and (public.is_admin_real() or (public.is_admin_demo() and owner_id = (select auth.uid())::text))
  );
