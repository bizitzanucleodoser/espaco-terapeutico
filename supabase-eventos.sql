-- BIZITZA | Estrutura inicial da agenda de eventos
-- Executar no SQL Editor do projeto Supabase.

create table if not exists public.eventos_bizitza (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null,
  event_date timestamptz,
  location text,
  signup_info text,
  media_type text not null check (media_type in ('image','video')),
  media_url text not null,
  status text not null default 'upcoming' check (status in ('upcoming','archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.eventos_bizitza enable row level security;

drop policy if exists "Eventos visiveis publicamente" on public.eventos_bizitza;
create policy "Eventos visiveis publicamente" on public.eventos_bizitza
for select to anon, authenticated using (true);

drop policy if exists "Admin pode inserir eventos" on public.eventos_bizitza;
create policy "Admin pode inserir eventos" on public.eventos_bizitza
for insert to authenticated
with check ((auth.jwt() ->> 'email') = 'bizitzajarcastro@gmail.com');

drop policy if exists "Admin pode atualizar eventos" on public.eventos_bizitza;
create policy "Admin pode atualizar eventos" on public.eventos_bizitza
for update to authenticated
using ((auth.jwt() ->> 'email') = 'bizitzajarcastro@gmail.com')
with check ((auth.jwt() ->> 'email') = 'bizitzajarcastro@gmail.com');

drop policy if exists "Admin pode eliminar eventos" on public.eventos_bizitza;
create policy "Admin pode eliminar eventos" on public.eventos_bizitza
for delete to authenticated
using ((auth.jwt() ->> 'email') = 'bizitzajarcastro@gmail.com');

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('eventos-bizitza', 'eventos-bizitza', true, 10485760, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = true, file_size_limit = 10485760, allowed_mime_types = array['image/jpeg','image/png','image/webp'];

drop policy if exists "Publico pode ver imagens de eventos" on storage.objects;
create policy "Publico pode ver imagens de eventos" on storage.objects
for select to anon, authenticated using (bucket_id = 'eventos-bizitza');

drop policy if exists "Admin pode carregar imagens de eventos" on storage.objects;
create policy "Admin pode carregar imagens de eventos" on storage.objects
for insert to authenticated
with check (bucket_id = 'eventos-bizitza' and (auth.jwt() ->> 'email') = 'bizitzajarcastro@gmail.com');

drop policy if exists "Admin pode atualizar imagens de eventos" on storage.objects;
create policy "Admin pode atualizar imagens de eventos" on storage.objects
for update to authenticated
using (bucket_id = 'eventos-bizitza' and (auth.jwt() ->> 'email') = 'bizitzajarcastro@gmail.com')
with check (bucket_id = 'eventos-bizitza' and (auth.jwt() ->> 'email') = 'bizitzajarcastro@gmail.com');

drop policy if exists "Admin pode eliminar imagens de eventos" on storage.objects;
create policy "Admin pode eliminar imagens de eventos" on storage.objects
for delete to authenticated
using (bucket_id = 'eventos-bizitza' and (auth.jwt() ->> 'email') = 'bizitzajarcastro@gmail.com');


-- CAMPOS ADICIONAIS: preços e gestão manual de vagas
-- Seguro para executar numa tabela já existente.
alter table public.eventos_bizitza
  add column if not exists price_label_1 text,
  add column if not exists price_value_1 numeric(10,2),
  add column if not exists price_label_2 text,
  add column if not exists price_value_2 numeric(10,2),
  add column if not exists capacity integer,
  add column if not exists available_spots integer,
  add column if not exists alert_threshold integer not null default 5;

comment on column public.eventos_bizitza.available_spots is
  'Número de vagas atualizado manualmente pelo administrador após confirmação da inscrição.';
comment on column public.eventos_bizitza.capacity is
  'Limite máximo de participantes definido pelo administrador.';
comment on column public.eventos_bizitza.alert_threshold is
  'Quando as vagas disponíveis forem iguais ou inferiores a este número, mostrar o alerta de últimas vagas.';
