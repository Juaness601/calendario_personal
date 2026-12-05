-- FocusDay — Esquema SQL para Supabase (PostgreSQL + RLS + Realtime)
-- Ejecuta este script completo en el SQL Editor de tu proyecto Supabase.

-- 1. Tabla principal de tareas
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  task_date date not null,
  title text not null check (char_length(trim(title)) > 0),
  category text not null check (
    category in (
      'cosas_importantes',
      'negocios_futuro',
      'estudio',
      'oficio_casa',
      'juegos'
    )
  ),
  priority integer not null check (priority >= 1),
  status text not null default 'pending' check (
    status in ('pending', 'completed', 'incomplete', 'moved')
  ),
  created_at timestamptz not null default now()
);

-- 2. Índices compuestos para consultas mensuales y lista diaria ordenada por prioridad
create index if not exists tasks_user_date_priority_idx
  on public.tasks (user_id, task_date, priority);

create index if not exists tasks_user_date_pending_idx
  on public.tasks (user_id, task_date, priority)
  where status = 'pending';

-- 3. Permisos explícitos para usuarios autenticados a través de Data API
grant usage on schema public to authenticated;
grant select, insert, update, delete on table public.tasks to authenticated;

-- 4. Row Level Security (RLS): aislamiento estricto por usuario
alter table public.tasks enable row level security;

drop policy if exists "tasks_select_own" on public.tasks;
create policy "tasks_select_own"
  on public.tasks
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "tasks_insert_own" on public.tasks;
create policy "tasks_insert_own"
  on public.tasks
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "tasks_update_own" on public.tasks;
create policy "tasks_update_own"
  on public.tasks
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "tasks_delete_own" on public.tasks;
create policy "tasks_delete_own"
  on public.tasks
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- 5. Habilitar sincronización en tiempo real (Supabase Realtime)
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'tasks'
  ) then
    alter publication supabase_realtime add table public.tasks;
  end if;
end $$;
