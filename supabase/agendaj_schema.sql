-- ============================================================================
-- AgendaJ — Esquema SQL aislado para proyecto compartido de Supabase (999help)
-- Prefijo exclusivo: agendaj_
-- No modifica tablas, políticas ni configuración de Auth de otras aplicaciones.
-- ============================================================================

-- 1. Tablas exclusivas de AgendaJ
create table if not exists public.agendaj_users (
  id uuid primary key default gen_random_uuid(),
  username text not null unique check (username ~ '^[a-z0-9._-]{3,32}$'),
  display_name text not null check (char_length(trim(display_name)) between 3 and 32),
  password_hash text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.agendaj_sessions (
  token uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.agendaj_users(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '180 days')
);

create table if not exists public.agendaj_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.agendaj_users(id) on delete cascade,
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

-- 2. Índices de rendimiento
create index if not exists agendaj_sessions_user_id_idx
  on public.agendaj_sessions (user_id);

create index if not exists agendaj_tasks_user_date_priority_idx
  on public.agendaj_tasks (user_id, task_date, priority);

create index if not exists agendaj_tasks_user_date_pending_idx
  on public.agendaj_tasks (user_id, task_date, priority)
  where status = 'pending';

-- 3. Seguridad: RLS habilitado + sin lectura directa desde REST (todo pasa por RPCs con token de sesión)
alter table public.agendaj_users enable row level security;
alter table public.agendaj_sessions enable row level security;
alter table public.agendaj_tasks enable row level security;

revoke all on table public.agendaj_users from public, anon, authenticated;
revoke all on table public.agendaj_sessions from public, anon, authenticated;
revoke all on table public.agendaj_tasks from public, anon, authenticated;

-- 4. Helper interno: validar token de sesión de AgendaJ
create or replace function public.agendaj_resolve_session_user(p_token uuid)
returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_user_id uuid;
begin
  if p_token is null then
    return null;
  end if;

  select s.user_id
    into v_user_id
  from public.agendaj_sessions s
  where s.token = p_token
    and s.expires_at > now();

  return v_user_id;
end;
$$;

revoke all on function public.agendaj_resolve_session_user(uuid) from public, anon, authenticated;

-- 5. Helper interno: renumerar prioridades pendientes 1..N en una fecha
create or replace function public.agendaj_renumber_day(p_user_id uuid, p_task_date date)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  with ranked as (
    select
      id,
      row_number() over (order by priority asc, created_at asc, id asc) as new_priority
    from public.agendaj_tasks
    where user_id = p_user_id
      and task_date = p_task_date
      and status = 'pending'
  )
  update public.agendaj_tasks t
  set priority = r.new_priority
  from ranked r
  where t.id = r.id
    and t.priority is distinct from r.new_priority;
end;
$$;

revoke all on function public.agendaj_renumber_day(uuid, date) from public, anon, authenticated;

-- 6. RPC de registro con usuario y contraseña (sin correo)
create or replace function public.agendaj_register(p_username text, p_password text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_raw_username text := trim(coalesce(p_username, ''));
  v_username text := lower(v_raw_username);
  v_user_id uuid;
  v_token uuid;
begin
  if v_username !~ '^[a-z0-9._-]{3,32}$' then
    raise exception 'El usuario debe tener entre 3 y 32 caracteres (solo letras, números, punto, guion o guion bajo).';
  end if;

  if char_length(coalesce(p_password, '')) < 4 then
    raise exception 'La contraseña debe tener al menos 4 caracteres.';
  end if;

  if exists (select 1 from public.agendaj_users where username = v_username) then
    raise exception 'Ese usuario ya existe. Inicia sesión con tu contraseña.';
  end if;

  insert into public.agendaj_users (username, display_name, password_hash)
  values (
    v_username,
    v_raw_username,
    extensions.crypt(p_password, extensions.gen_salt('bf'))
  )
  returning id into v_user_id;

  insert into public.agendaj_sessions (user_id)
  values (v_user_id)
  returning token into v_token;

  return jsonb_build_object(
    'token', v_token,
    'user', jsonb_build_object(
      'id', v_user_id,
      'username', v_username,
      'display_name', v_raw_username
    )
  );
end;
$$;

-- 7. RPC de inicio de sesión con usuario y contraseña
create or replace function public.agendaj_login(p_username text, p_password text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_username text := lower(trim(coalesce(p_username, '')));
  v_user record;
  v_token uuid;
begin
  if v_username = '' or coalesce(p_password, '') = '' then
    raise exception 'Ingresa tu usuario y contraseña.';
  end if;

  select id, username, display_name, password_hash
    into v_user
  from public.agendaj_users
  where username = v_username;

  if not found or extensions.crypt(p_password, v_user.password_hash) <> v_user.password_hash then
    raise exception 'Usuario o contraseña incorrectos.';
  end if;

  insert into public.agendaj_sessions (user_id)
  values (v_user.id)
  returning token into v_token;

  return jsonb_build_object(
    'token', v_token,
    'user', jsonb_build_object(
      'id', v_user.id,
      'username', v_user.username,
      'display_name', v_user.display_name
    )
  );
end;
$$;

-- 8. RPC para validar sesión actual
create or replace function public.agendaj_me(p_token uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_user record;
begin
  if p_token is null then
    return null;
  end if;

  select u.id, u.username, u.display_name
    into v_user
  from public.agendaj_sessions s
  join public.agendaj_users u on u.id = s.user_id
  where s.token = p_token
    and s.expires_at > now();

  if not found then
    return null;
  end if;

  return jsonb_build_object(
    'id', v_user.id,
    'username', v_user.username,
    'display_name', v_user.display_name
  );
end;
$$;

-- 9. RPC para cerrar sesión solo en este dispositivo
create or replace function public.agendaj_logout(p_token uuid)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if p_token is not null then
    delete from public.agendaj_sessions where token = p_token;
  end if;
end;
$$;

-- 10. RPC para listar todas las tareas del usuario autenticado
create or replace function public.agendaj_list_tasks(p_token uuid)
returns setof public.agendaj_tasks
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_user_id uuid;
begin
  v_user_id := public.agendaj_resolve_session_user(p_token);
  if v_user_id is null then
    raise exception 'Sesión inválida o expirada.';
  end if;

  return query
  select *
  from public.agendaj_tasks
  where user_id = v_user_id
  order by task_date asc, priority asc, created_at asc;
end;
$$;

-- 11. RPC atómico para crear tarea en una prioridad exacta (desplazando las demás)
create or replace function public.agendaj_create_task(
  p_token uuid,
  p_task_date date,
  p_title text,
  p_category text,
  p_priority integer
)
returns public.agendaj_tasks
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_user_id uuid;
  v_pending_count integer;
  v_target_priority integer;
  v_created public.agendaj_tasks;
begin
  v_user_id := public.agendaj_resolve_session_user(p_token);
  if v_user_id is null then
    raise exception 'Sesión inválida o expirada.';
  end if;

  perform public.agendaj_renumber_day(v_user_id, p_task_date);

  select count(*)
    into v_pending_count
  from public.agendaj_tasks
  where user_id = v_user_id
    and task_date = p_task_date
    and status = 'pending';

  v_target_priority := greatest(1, least(coalesce(p_priority, v_pending_count + 1), v_pending_count + 1));

  update public.agendaj_tasks
  set priority = priority + 1
  where user_id = v_user_id
    and task_date = p_task_date
    and status = 'pending'
    and priority >= v_target_priority;

  insert into public.agendaj_tasks (user_id, task_date, title, category, priority, status)
  values (v_user_id, p_task_date, trim(p_title), p_category, v_target_priority, 'pending')
  returning * into v_created;

  return v_created;
end;
$$;

-- 12. RPC atómico para reordenar prioridades pendientes de un día
create or replace function public.agendaj_reorder_tasks(
  p_token uuid,
  p_task_date date,
  p_ordered_ids uuid[]
)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_user_id uuid;
begin
  v_user_id := public.agendaj_resolve_session_user(p_token);
  if v_user_id is null then
    raise exception 'Sesión inválida o expirada.';
  end if;

  with incoming as (
    select id, ord::integer as new_priority
    from unnest(p_ordered_ids) with ordinality as u(id, ord)
  )
  update public.agendaj_tasks t
  set priority = i.new_priority
  from incoming i
  where t.id = i.id
    and t.user_id = v_user_id
    and t.task_date = p_task_date
    and t.status = 'pending';

  perform public.agendaj_renumber_day(v_user_id, p_task_date);
end;
$$;

-- 13. RPC atómico para cerrar tarea (Completa / Incompleta / Continuar mañana)
create or replace function public.agendaj_close_task(
  p_token uuid,
  p_task_id uuid,
  p_status text,
  p_clone_to_date date default null
)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_user_id uuid;
  v_task public.agendaj_tasks;
  v_next_tomorrow_priority integer;
begin
  v_user_id := public.agendaj_resolve_session_user(p_token);
  if v_user_id is null then
    raise exception 'Sesión inválida o expirada.';
  end if;

  if p_status not in ('completed', 'incomplete', 'moved') then
    raise exception 'Estado de cierre no válido.';
  end if;

  select *
    into v_task
  from public.agendaj_tasks
  where id = p_task_id
    and user_id = v_user_id;

  if not found then
    raise exception 'Tarea no encontrada.';
  end if;

  update public.agendaj_tasks
  set status = p_status
  where id = v_task.id
    and user_id = v_user_id;

  perform public.agendaj_renumber_day(v_user_id, v_task.task_date);

  if p_status = 'moved' and p_clone_to_date is not null then
    select coalesce(count(*), 0) + 1
      into v_next_tomorrow_priority
    from public.agendaj_tasks
    where user_id = v_user_id
      and task_date = p_clone_to_date
      and status = 'pending';

    insert into public.agendaj_tasks (user_id, task_date, title, category, priority, status)
    values (v_user_id, p_clone_to_date, v_task.title, v_task.category, v_next_tomorrow_priority, 'pending');
  end if;
end;
$$;

-- 14. RPC atómico para restaurar tarea cerrada a pendientes
create or replace function public.agendaj_reopen_task(
  p_token uuid,
  p_task_id uuid
)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_user_id uuid;
  v_task_date date;
  v_next_priority integer;
begin
  v_user_id := public.agendaj_resolve_session_user(p_token);
  if v_user_id is null then
    raise exception 'Sesión inválida o expirada.';
  end if;

  select task_date
    into v_task_date
  from public.agendaj_tasks
  where id = p_task_id
    and user_id = v_user_id;

  if not found then
    raise exception 'Tarea no encontrada.';
  end if;

  select coalesce(count(*), 0) + 1
    into v_next_priority
  from public.agendaj_tasks
  where user_id = v_user_id
    and task_date = v_task_date
    and status = 'pending';

  update public.agendaj_tasks
  set status = 'pending',
      priority = v_next_priority
  where id = p_task_id
    and user_id = v_user_id;
end;
$$;

-- 15. RPC atómico para eliminar tarea y renumerar el día
create or replace function public.agendaj_delete_task(
  p_token uuid,
  p_task_id uuid
)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_user_id uuid;
  v_task_date date;
begin
  v_user_id := public.agendaj_resolve_session_user(p_token);
  if v_user_id is null then
    raise exception 'Sesión inválida o expirada.';
  end if;

  delete from public.agendaj_tasks
  where id = p_task_id
    and user_id = v_user_id
  returning task_date into v_task_date;

  if v_task_date is not null then
    perform public.agendaj_renumber_day(v_user_id, v_task_date);
  end if;
end;
$$;

-- 16. Permisos explícitos solo sobre las funciones RPC públicas de AgendaJ
revoke all on function public.agendaj_register(text, text) from public;
revoke all on function public.agendaj_login(text, text) from public;
revoke all on function public.agendaj_me(uuid) from public;
revoke all on function public.agendaj_logout(uuid) from public;
revoke all on function public.agendaj_list_tasks(uuid) from public;
revoke all on function public.agendaj_create_task(uuid, date, text, text, integer) from public;
revoke all on function public.agendaj_reorder_tasks(uuid, date, uuid[]) from public;
revoke all on function public.agendaj_close_task(uuid, uuid, text, date) from public;
revoke all on function public.agendaj_reopen_task(uuid, uuid) from public;
revoke all on function public.agendaj_delete_task(uuid, uuid) from public;

grant execute on function public.agendaj_register(text, text) to anon, authenticated;
grant execute on function public.agendaj_login(text, text) to anon, authenticated;
grant execute on function public.agendaj_me(uuid) to anon, authenticated;
grant execute on function public.agendaj_logout(uuid) to anon, authenticated;
grant execute on function public.agendaj_list_tasks(uuid) to anon, authenticated;
grant execute on function public.agendaj_create_task(uuid, date, text, text, integer) to anon, authenticated;
grant execute on function public.agendaj_reorder_tasks(uuid, date, uuid[]) to anon, authenticated;
grant execute on function public.agendaj_close_task(uuid, uuid, text, date) to anon, authenticated;
grant execute on function public.agendaj_reopen_task(uuid, uuid) to anon, authenticated;
grant execute on function public.agendaj_delete_task(uuid, uuid) to anon, authenticated;
