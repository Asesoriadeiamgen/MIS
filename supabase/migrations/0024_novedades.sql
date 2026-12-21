-- Sección "Novedades y promos" de la home: tarjetas cortas (etiqueta +
-- título + link opcional) que el admin agrega, reordena y prende/apaga.
-- Mismo esquema que la sección equivalente de luaazul.com.ar.
create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  tag text not null,
  title text not null,
  href text,
  color text not null default 'lila-suave',
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.announcements enable row level security;

create policy "announcements_public_read" on public.announcements
  for select using (is_active);
create policy "announcements_admin_write" on public.announcements
  for all using (public.is_admin()) with check (public.is_admin());
