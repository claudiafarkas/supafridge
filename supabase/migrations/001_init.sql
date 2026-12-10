-- Supafridge schema. Run this once in the Supabase SQL editor.

create table if not exists public.fridge_room (
  id int primary key default 1 check (id = 1),
  style text not null default 'modern' check (style in ('modern', 'oldschool', 'futuristic')),
  updated_at timestamptz not null default now()
);

insert into public.fridge_room (id, style)
values (1, 'modern')
on conflict (id) do nothing;

create table if not exists public.fridge_items (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('note', 'whiteboard', 'frame', 'strip', 'todo')),
  x double precision not null default 0,
  y double precision not null default 0,
  rotation double precision not null default 0,
  z_index int not null default 1,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.fridge_todos (
  id uuid primary key default gen_random_uuid(),
  text text not null,
  done boolean not null default false,
  position int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.fridge_photos (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('frame', 'strip')),
  slot int not null default 0,
  storage_path text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.fridge_strokes (
  id uuid primary key default gen_random_uuid(),
  points jsonb not null,
  color text not null,
  width double precision not null default 2.4,
  created_at timestamptz not null default now()
);

insert into public.fridge_items (id, kind, x, y, rotation, z_index, payload) values
  ('11111111-1111-4111-8111-111111111111', 'whiteboard', 3.5, 3.5, -0.6, 2, '{}'),
  ('22222222-2222-4222-8222-222222222222', 'frame', 61, 4, 1.2, 3, '{}'),
  ('33333333-3333-4333-8333-333333333333', 'strip', 69, 34, 2.4, 4, '{}'),
  ('44444444-4444-4444-8444-444444444444', 'todo', 3.5, 56, -1, 5, '{}'),
  ('55555555-5555-4555-8555-555555555555', 'note', 26, 9, -4, 6, '{"text":"The leftovers labeled MAYBE are from March.","color":"lemon"}'),
  ('66666666-6666-4666-8666-666666666666', 'note', 44, 41, 3, 7, '{"text":"Who finished the oat milk and left the evidence.","color":"pink"}')
on conflict (id) do nothing;

insert into public.fridge_todos (id, text, done, position) values
  ('77777777-7777-4777-8777-777777777777', 'Buy milk. The real kind.', false, 1),
  ('88888888-8888-4888-8888-888888888888', 'Interrogate the cheese.', false, 2)
on conflict (id) do nothing;

alter table public.fridge_room enable row level security;
alter table public.fridge_items enable row level security;
alter table public.fridge_todos enable row level security;
alter table public.fridge_photos enable row level security;
alter table public.fridge_strokes enable row level security;

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.fridge_room to anon, authenticated;
grant select, insert, update, delete on public.fridge_items to anon, authenticated;
grant select, insert, update, delete on public.fridge_todos to anon, authenticated;
grant select, insert, update, delete on public.fridge_photos to anon, authenticated;
grant select, insert, update, delete on public.fridge_strokes to anon, authenticated;

drop policy if exists "fridge room all" on public.fridge_room;
create policy "fridge room all" on public.fridge_room
  for all to anon, authenticated using (true) with check (true);

drop policy if exists "fridge items all" on public.fridge_items;
create policy "fridge items all" on public.fridge_items
  for all to anon, authenticated using (true) with check (true);

drop policy if exists "fridge todos all" on public.fridge_todos;
create policy "fridge todos all" on public.fridge_todos
  for all to anon, authenticated using (true) with check (true);

drop policy if exists "fridge photos all" on public.fridge_photos;
create policy "fridge photos all" on public.fridge_photos
  for all to anon, authenticated using (true) with check (true);

drop policy if exists "fridge strokes all" on public.fridge_strokes;
create policy "fridge strokes all" on public.fridge_strokes
  for all to anon, authenticated using (true) with check (true);

insert into storage.buckets (id, name, public)
values ('fridge-photos', 'fridge-photos', true)
on conflict (id) do update set public = true;

drop policy if exists "fridge photo read" on storage.objects;
create policy "fridge photo read" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'fridge-photos');

drop policy if exists "fridge photo insert" on storage.objects;
create policy "fridge photo insert" on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'fridge-photos');

drop policy if exists "fridge photo delete" on storage.objects;
create policy "fridge photo delete" on storage.objects
  for delete to anon, authenticated
  using (bucket_id = 'fridge-photos');

do $$
begin
  alter publication supabase_realtime add table public.fridge_room;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.fridge_items;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.fridge_todos;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.fridge_photos;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.fridge_strokes;
exception when duplicate_object then null;
end $$;
