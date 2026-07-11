-- Lists (categories)
create table public.lists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);

-- Tasks
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  list_id uuid references public.lists(id) on delete set null,
  title text not null,
  priority text not null default 'medium' check (priority in ('low','medium','high')),
  due_date date,
  status text not null default 'new' check (status in ('new','working','done','canceled')),
  created_at timestamptz not null default now()
);

-- Row Level Security
alter table public.lists enable row level security;
alter table public.tasks enable row level security;

create policy "own lists" on public.lists
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "own tasks" on public.tasks
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Grant table privileges to the Supabase API roles (RLS still enforces per-user access
-- for anon/authenticated; service_role bypasses RLS). Without these DML grants the API
-- roles get "permission denied for table" errors.
grant select, insert, update, delete on public.lists to anon, authenticated, service_role;
grant select, insert, update, delete on public.tasks to anon, authenticated, service_role;
