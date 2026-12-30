-- =============================================================================
-- Mis Clientes — Biblioteca Nissan (material privado de capacitación)
-- Se pega completo en: Supabase → SQL Editor → New query → Run.
-- Se puede ejecutar varias veces sin dañar nada.
--
-- Las diapositivas NO van en GitHub (el repositorio es público): se guardan en
-- un espacio privado de Supabase Storage y solo las ven las cuentas de la tabla
-- `biblioteca_acceso`. Esa tabla solo se cambia desde aquí, nunca desde la app.
--
-- ANTES DE EJECUTARLO: cambia los dos correos del paso 3 por los de las cuentas
-- que ya existen en la app. No subas a GitHub este archivo con correos reales.
-- =============================================================================

-- 1) Quién puede entrar (y quién puede además cargar el contenido)
create table if not exists public.biblioteca_acceso (
  user_id     uuid primary key references auth.users(id) on delete cascade,
  puede_subir boolean not null default false,
  creado      timestamptz not null default now()
);
alter table public.biblioteca_acceso enable row level security;
drop policy if exists "biblioteca: ver mi permiso" on public.biblioteca_acceso;
create policy "biblioteca: ver mi permiso" on public.biblioteca_acceso
  for select to authenticated using (user_id = (select auth.uid()));
revoke all on public.biblioteca_acceso from anon, authenticated;
grant select on public.biblioteca_acceso to authenticated;

-- 2) Espacio privado para las diapositivas (máximo 5 MB por archivo)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('biblioteca', 'biblioteca', false, 5242880, array['image/jpeg', 'application/json'])
on conflict (id) do update
  set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "biblioteca: ver" on storage.objects;
drop policy if exists "biblioteca: cargar" on storage.objects;
drop policy if exists "biblioteca: reemplazar" on storage.objects;
create policy "biblioteca: ver" on storage.objects for select to authenticated
  using (bucket_id = 'biblioteca' and exists (
    select 1 from public.biblioteca_acceso a where a.user_id = (select auth.uid())));
create policy "biblioteca: cargar" on storage.objects for insert to authenticated
  with check (bucket_id = 'biblioteca' and exists (
    select 1 from public.biblioteca_acceso a where a.user_id = (select auth.uid()) and a.puede_subir));
create policy "biblioteca: reemplazar" on storage.objects for update to authenticated
  using (bucket_id = 'biblioteca' and exists (
    select 1 from public.biblioteca_acceso a where a.user_id = (select auth.uid()) and a.puede_subir))
  with check (bucket_id = 'biblioteca' and exists (
    select 1 from public.biblioteca_acceso a where a.user_id = (select auth.uid()) and a.puede_subir));

-- 3) Cuentas autorizadas. El segundo valor: true = también puede cargar el contenido.
insert into public.biblioteca_acceso (user_id, puede_subir)
select u.id, v.puede_subir
from (values
  ('CORREO_DE_QUIEN_LA_USA@ejemplo.com',   false),
  ('CORREO_DE_QUIEN_LA_CARGA@ejemplo.com', true)
) as v(correo, puede_subir)
join auth.users u on lower(u.email) = lower(v.correo)
on conflict (user_id) do update set puede_subir = excluded.puede_subir;

-- 4) Resultado: aquí deben salir las cuentas autorizadas. Si falta una, el correo
--    está mal escrito o esa persona todavía no tiene cuenta en la app.
--    (Para quitarle el acceso a alguien:
--     delete from public.biblioteca_acceso where user_id = (select id from auth.users where email = '…');)
select u.email, a.puede_subir
from public.biblioteca_acceso a join auth.users u on u.id = a.user_id
order by u.email;
