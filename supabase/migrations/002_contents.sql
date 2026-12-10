-- Shelves inside the fridge. Run this after 001_init.sql.

create table if not exists public.fridge_contents (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  shelf int not null default 0 check (shelf between 0 and 2),
  emoji text not null default '🥛',
  created_at timestamptz not null default now()
);

insert into public.fridge_contents (id, name, shelf, emoji) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1', 'Oat milk, mostly gone', 0, '🥛'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2', 'Cheese with a past', 1, '🧀'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3', 'One heroic pickle', 1, '🥒'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa4', 'A single grape', 2, '🍇')
on conflict (id) do nothing;

alter table public.fridge_contents enable row level security;

grant select, insert, update, delete on public.fridge_contents to anon, authenticated;

drop policy if exists "fridge contents all" on public.fridge_contents;
create policy "fridge contents all" on public.fridge_contents
  for all to anon, authenticated using (true) with check (true);

do $$
begin
  alter publication supabase_realtime add table public.fridge_contents;
exception when duplicate_object then null;
end $$;
