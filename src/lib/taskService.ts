import type { RealtimeChannel } from '@supabase/supabase-js';
import type { AppUser, Task, TaskCategory, TaskStatus } from '@/types/task';
import { addDays } from './dates';
import {
  createLocalTaskId,
  getLocalSession,
  loadLocalTasks,
  localEnterDemo,
  localSignIn,
  localSignOut,
  localSignUp,
  saveLocalTasks,
} from './localStore';
import {
  applyTaskClosure,
  getNextPriority,
  getSortedPending,
  insertPendingAtPriority,
  movePendingTask,
  normalizeDayPending,
} from './priority';
import { getSupabaseClient, isSupabaseConfigured } from './supabase';

const CLOUD_TOKEN_KEY = 'agendaj_cloud_session_token_v1';

let activeSyncChannel: RealtimeChannel | null = null;

function getStoredCloudToken(): string | null {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') {
    return null;
  }
  return window.localStorage.getItem(CLOUD_TOKEN_KEY);
}

function setStoredCloudToken(token: string | null): void {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') {
    return;
  }
  if (!token) {
    window.localStorage.removeItem(CLOUD_TOKEN_KEY);
  } else {
    window.localStorage.setItem(CLOUD_TOKEN_KEY, token);
  }
}

function parseRpcUser(raw: unknown): AppUser | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.id !== 'string' || typeof obj.username !== 'string') return null;
  return {
    id: obj.id,
    username: obj.username,
    displayName:
      typeof obj.display_name === 'string' && obj.display_name.trim()
        ? obj.display_name
        : obj.username,
  };
}

function notifyOtherDevices(): void {
  if (!activeSyncChannel) return;
  void activeSyncChannel
    .send({
      type: 'broadcast',
      event: 'tasks_changed',
      payload: { ts: Date.now() },
    })
    .catch(() => undefined);
}

export interface AuthResult {
  user?: AppUser;
  error?: string;
}

export async function fetchCurrentUser(): Promise<AppUser | null> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return getLocalSession();
  }

  const token = getStoredCloudToken();
  if (!token) {
    return null;
  }

  const { data, error } = await supabase.rpc('agendaj_me', { p_token: token });
  if (error || !data) {
    setStoredCloudToken(null);
    return null;
  }

  const user = parseRpcUser(data);
  if (!user) {
    setStoredCloudToken(null);
    return null;
  }

  return user;
}

export async function signInWithUsername(
  username: string,
  password: string
): Promise<AuthResult> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return localSignIn(username, password);
  }

  const { data, error } = await supabase.rpc('agendaj_login', {
    p_username: username.trim(),
    p_password: password,
  });

  if (error) {
    return { error: error.message || 'Usuario o contraseña incorrectos.' };
  }

  const payload = data as { token?: string; user?: unknown } | null;
  const user = parseRpcUser(payload?.user);
  if (!payload?.token || !user) {
    return { error: 'No se pudo iniciar sesión. Intenta nuevamente.' };
  }

  setStoredCloudToken(payload.token);
  return { user };
}

export async function signUpWithUsername(
  username: string,
  password: string
): Promise<AuthResult> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return localSignUp(username, password);
  }

  const { data, error } = await supabase.rpc('agendaj_register', {
    p_username: username.trim(),
    p_password: password,
  });

  if (error) {
    return { error: error.message || 'No se pudo crear el usuario.' };
  }

  const payload = data as { token?: string; user?: unknown } | null;
  const user = parseRpcUser(payload?.user);
  if (!payload?.token || !user) {
    return { error: 'No se pudo crear la cuenta. Intenta nuevamente.' };
  }

  setStoredCloudToken(payload.token);
  return { user };
}

export async function enterLocalDemoAccount(): Promise<AppUser> {
  return localEnterDemo();
}

export async function signOutUser(): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    localSignOut();
    return;
  }

  const token = getStoredCloudToken();
  setStoredCloudToken(null);
  if (token) {
    await supabase.rpc('agendaj_logout', { p_token: token });
  }
}

export async function fetchAllUserTasks(userId: string): Promise<Task[]> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return loadLocalTasks(userId);
  }

  const token = getStoredCloudToken();
  if (!token) {
    throw new Error('Sesión no encontrada. Vuelve a iniciar sesión.');
  }

  const { data, error } = await supabase.rpc('agendaj_list_tasks', {
    p_token: token,
  });

  if (error) {
    throw new Error(`No se pudieron cargar tus tareas: ${error.message}`);
  }

  return (data ?? []) as Task[];
}

export async function createTaskWithPriority(
  allTasks: Task[],
  userId: string,
  payload: {
    task_date: string;
    title: string;
    category: TaskCategory;
    priority: number;
  }
): Promise<Task[]> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    const dayTasks = allTasks.filter((t) => t.task_date === payload.task_date);
    const otherTasks = allTasks.filter((t) => t.task_date !== payload.task_date);

    const draftTask: Task = {
      id: createLocalTaskId(),
      user_id: userId,
      task_date: payload.task_date,
      title: payload.title.trim(),
      category: payload.category,
      priority: payload.priority,
      status: 'pending',
      created_at: new Date().toISOString(),
    };

    const { tasks: nextDayTasks } = insertPendingAtPriority(dayTasks, draftTask, payload.priority);
    const merged = [...otherTasks, ...nextDayTasks];
    saveLocalTasks(userId, merged);
    return merged;
  }

  const token = getStoredCloudToken();
  if (!token) {
    throw new Error('Sesión inválida. Vuelve a iniciar sesión.');
  }

  const { error } = await supabase.rpc('agendaj_create_task', {
    p_token: token,
    p_task_date: payload.task_date,
    p_title: payload.title.trim(),
    p_category: payload.category,
    p_priority: payload.priority,
  });

  if (error) {
    throw new Error(error.message || 'No se pudo guardar la tarea.');
  }

  notifyOtherDevices();
  return fetchAllUserTasks(userId);
}

export async function reorderTasksForDay(
  allTasks: Task[],
  userId: string,
  taskDate: string,
  activeId: string,
  targetId: string
): Promise<Task[]> {
  const dayTasks = allTasks.filter((t) => t.task_date === taskDate);
  const otherTasks = allTasks.filter((t) => t.task_date !== taskDate);

  const { tasks: nextDayTasks, changed } = movePendingTask(dayTasks, activeId, targetId);
  if (changed.length === 0) return allTasks;

  const supabase = getSupabaseClient();
  if (!supabase) {
    const merged = [...otherTasks, ...nextDayTasks];
    saveLocalTasks(userId, merged);
    return merged;
  }

  const token = getStoredCloudToken();
  if (!token) {
    throw new Error('Sesión inválida. Vuelve a iniciar sesión.');
  }

  const orderedPendingIds = getSortedPending(nextDayTasks).map((t) => t.id);

  const { error } = await supabase.rpc('agendaj_reorder_tasks', {
    p_token: token,
    p_task_date: taskDate,
    p_ordered_ids: orderedPendingIds,
  });

  if (error) {
    throw new Error(`No se pudo guardar el nuevo orden: ${error.message}`);
  }

  notifyOtherDevices();
  return [...otherTasks, ...nextDayTasks];
}

export async function closeTask(
  allTasks: Task[],
  userId: string,
  taskDate: string,
  taskId: string,
  status: Exclude<TaskStatus, 'pending'>
): Promise<{ tasks: Task[]; clonedTomorrowDate?: string }> {
  const tomorrowKey = status === 'moved' ? addDays(taskDate, 1) : undefined;
  const supabase = getSupabaseClient();

  if (!supabase) {
    const dayTasks = allTasks.filter((t) => t.task_date === taskDate);
    const otherTasks = allTasks.filter((t) => t.task_date !== taskDate);

    const { tasks: nextDayTasks, updatedTask } = applyTaskClosure(dayTasks, taskId, status);
    if (!updatedTask) {
      return { tasks: allTasks };
    }

    const extraTasks: Task[] = [];
    if (status === 'moved' && tomorrowKey) {
      const tomorrowTasks = otherTasks.filter((t) => t.task_date === tomorrowKey);
      const tomorrowPriority = getNextPriority(tomorrowTasks);
      extraTasks.push({
        id: createLocalTaskId(),
        user_id: userId,
        task_date: tomorrowKey,
        title: updatedTask.title,
        category: updatedTask.category,
        priority: tomorrowPriority,
        status: 'pending',
        created_at: new Date().toISOString(),
      });
    }

    const merged = [...otherTasks, ...nextDayTasks, ...extraTasks];
    saveLocalTasks(userId, merged);
    return { tasks: merged, clonedTomorrowDate: tomorrowKey };
  }

  const token = getStoredCloudToken();
  if (!token) {
    throw new Error('Sesión inválida. Vuelve a iniciar sesión.');
  }

  const { error } = await supabase.rpc('agendaj_close_task', {
    p_token: token,
    p_task_id: taskId,
    p_status: status,
    p_clone_to_date: tomorrowKey ?? null,
  });

  if (error) {
    throw new Error(`No se pudo actualizar la tarea: ${error.message}`);
  }

  notifyOtherDevices();
  const fresh = await fetchAllUserTasks(userId);
  return { tasks: fresh, clonedTomorrowDate: tomorrowKey };
}

export async function reopenClosedTask(
  allTasks: Task[],
  userId: string,
  taskDate: string,
  taskId: string
): Promise<Task[]> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    const dayTasks = allTasks.filter((t) => t.task_date === taskDate);
    const otherTasks = allTasks.filter((t) => t.task_date !== taskDate);

    const nextPriority = getNextPriority(dayTasks);
    const nextDayTasks = dayTasks.map((t) =>
      t.id === taskId ? { ...t, status: 'pending' as const, priority: nextPriority } : t
    );
    const merged = [...otherTasks, ...nextDayTasks];
    saveLocalTasks(userId, merged);
    return merged;
  }

  const token = getStoredCloudToken();
  if (!token) {
    throw new Error('Sesión inválida. Vuelve a iniciar sesión.');
  }

  const { error } = await supabase.rpc('agendaj_reopen_task', {
    p_token: token,
    p_task_id: taskId,
  });

  if (error) {
    throw new Error(`No se pudo restaurar la tarea: ${error.message}`);
  }

  notifyOtherDevices();
  return fetchAllUserTasks(userId);
}

export async function deleteTaskById(
  allTasks: Task[],
  userId: string,
  taskDate: string,
  taskId: string
): Promise<Task[]> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    const remainingDay = allTasks.filter((t) => t.task_date === taskDate && t.id !== taskId);
    const otherTasks = allTasks.filter((t) => t.task_date !== taskDate);

    const { tasks: normalizedDay } = normalizeDayPending(remainingDay);
    const merged = [...otherTasks, ...normalizedDay];
    saveLocalTasks(userId, merged);
    return merged;
  }

  const token = getStoredCloudToken();
  if (!token) {
    throw new Error('Sesión inválida. Vuelve a iniciar sesión.');
  }

  const { error } = await supabase.rpc('agendaj_delete_task', {
    p_token: token,
    p_task_id: taskId,
  });

  if (error) {
    throw new Error(`No se pudo eliminar la tarea: ${error.message}`);
  }

  notifyOtherDevices();
  return fetchAllUserTasks(userId);
}

export function subscribeToRealtimeTasks(
  userId: string,
  onSyncNeeded: () => void
): () => void {
  const supabase = getSupabaseClient();
  if (!supabase || !isSupabaseConfigured) {
    return () => undefined;
  }

  const channel = supabase
    .channel(`agendaj-sync-${userId}`, {
      config: {
        broadcast: { self: false },
      },
    })
    .on('broadcast', { event: 'tasks_changed' }, () => {
      onSyncNeeded();
    })
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        activeSyncChannel = channel;
      }
    });

  return () => {
    if (activeSyncChannel === channel) {
      activeSyncChannel = null;
    }
    supabase.removeChannel(channel);
  };
}
