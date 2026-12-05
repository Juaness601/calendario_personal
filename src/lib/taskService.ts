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
  insertPendingAtPriority,
  movePendingTask,
  normalizeDayPending,
} from './priority';
import { getSupabaseClient, isSupabaseConfigured } from './supabase';

export interface AuthResult {
  user?: AppUser;
  error?: string;
  needsEmailConfirmation?: boolean;
}

export async function fetchCurrentUser(): Promise<AppUser | null> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return getLocalSession();
  }

  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    return null;
  }

  return {
    id: data.user.id,
    email: data.user.email ?? '',
  };
}

export async function signInWithEmail(email: string, password: string): Promise<AuthResult> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return localSignIn(email, password);
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (error) {
    if (error.message.toLowerCase().includes('invalid login credentials')) {
      return { error: 'Correo o contraseña incorrectos.' };
    }
    if (error.message.toLowerCase().includes('email not confirmed')) {
      return { error: 'Confirma tu correo electrónico antes de iniciar sesión.' };
    }
    return { error: error.message };
  }

  if (!data.user) {
    return { error: 'No se pudo iniciar sesión. Intenta de nuevo.' };
  }

  return {
    user: {
      id: data.user.id,
      email: data.user.email ?? email.trim(),
    },
  };
}

export async function signUpWithEmail(email: string, password: string): Promise<AuthResult> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return localSignUp(email, password);
  }

  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
  });

  if (error) {
    return { error: error.message };
  }

  if (!data.user) {
    return { error: 'No se pudo crear la cuenta.' };
  }

  if (!data.session) {
    return {
      needsEmailConfirmation: true,
    };
  }

  return {
    user: {
      id: data.user.id,
      email: data.user.email ?? email.trim(),
    },
  };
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
  await supabase.auth.signOut();
}

export async function fetchAllUserTasks(userId: string): Promise<Task[]> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return loadLocalTasks(userId);
  }

  const { data, error } = await supabase
    .from('tasks')
    .select('id, user_id, task_date, title, category, priority, status, created_at')
    .eq('user_id', userId)
    .order('task_date', { ascending: true })
    .order('priority', { ascending: true })
    .order('created_at', { ascending: true });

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

  const { tasks: nextDayTasks, shiftedExisting, inserted } = insertPendingAtPriority(
    dayTasks,
    draftTask,
    payload.priority
  );

  const supabase = getSupabaseClient();
  if (!supabase) {
    const merged = [...otherTasks, ...nextDayTasks];
    saveLocalTasks(userId, merged);
    return merged;
  }

  // Update shifted priorities first so order stays coherent
  if (shiftedExisting.length > 0) {
    await Promise.all(
      shiftedExisting.map((t) =>
        supabase
          .from('tasks')
          .update({ priority: t.priority })
          .eq('id', t.id)
          .eq('user_id', userId)
      )
    );
  }

  const { data, error } = await supabase
    .from('tasks')
    .insert({
      user_id: userId,
      task_date: inserted.task_date,
      title: inserted.title,
      category: inserted.category,
      priority: inserted.priority,
      status: 'pending',
    })
    .select('id, user_id, task_date, title, category, priority, status, created_at')
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? 'No se pudo guardar la tarea.');
  }

  const finalDayTasks = nextDayTasks.map((t) => (t.id === inserted.id ? (data as Task) : t));
  return [...otherTasks, ...finalDayTasks];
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

  const merged = [...otherTasks, ...nextDayTasks];
  const supabase = getSupabaseClient();
  if (!supabase) {
    saveLocalTasks(userId, merged);
    return merged;
  }

  await Promise.all(
    changed.map((t) =>
      supabase
        .from('tasks')
        .update({ priority: t.priority })
        .eq('id', t.id)
        .eq('user_id', userId)
    )
  );

  return merged;
}

export async function closeTask(
  allTasks: Task[],
  userId: string,
  taskDate: string,
  taskId: string,
  status: Exclude<TaskStatus, 'pending'>
): Promise<{ tasks: Task[]; clonedTomorrowDate?: string }> {
  const dayTasks = allTasks.filter((t) => t.task_date === taskDate);
  const otherTasks = allTasks.filter((t) => t.task_date !== taskDate);

  const { tasks: nextDayTasks, updatedTask, renumbered } = applyTaskClosure(
    dayTasks,
    taskId,
    status
  );

  if (!updatedTask) {
    return { tasks: allTasks };
  }

  let extraTasks: Task[] = [];
  let clonedTomorrowDate: string | undefined;

  // "Continuar mañana": clone title + category to date + 1 day with next available priority
  if (status === 'moved') {
    const tomorrowKey = addDays(taskDate, 1);
    clonedTomorrowDate = tomorrowKey;
    const tomorrowTasks = otherTasks.filter((t) => t.task_date === tomorrowKey);
    const tomorrowPriority = getNextPriority(tomorrowTasks);

    const clonedTask: Task = {
      id: createLocalTaskId(),
      user_id: userId,
      task_date: tomorrowKey,
      title: updatedTask.title,
      category: updatedTask.category,
      priority: tomorrowPriority,
      status: 'pending',
      created_at: new Date().toISOString(),
    };
    extraTasks = [clonedTask];
  }

  const supabase = getSupabaseClient();
  if (!supabase) {
    const merged = [...otherTasks, ...nextDayTasks, ...extraTasks];
    saveLocalTasks(userId, merged);
    return { tasks: merged, clonedTomorrowDate };
  }

  const updateOps = [
    supabase
      .from('tasks')
      .update({ status })
      .eq('id', taskId)
      .eq('user_id', userId),
    ...renumbered.map((t) =>
      supabase
        .from('tasks')
        .update({ priority: t.priority })
        .eq('id', t.id)
        .eq('user_id', userId)
    ),
  ];

  await Promise.all(updateOps);

  if (extraTasks.length > 0) {
    const clone = extraTasks[0];
    const { data, error } = await supabase
      .from('tasks')
      .insert({
        user_id: userId,
        task_date: clone.task_date,
        title: clone.title,
        category: clone.category,
        priority: clone.priority,
        status: 'pending',
      })
      .select('id, user_id, task_date, title, category, priority, status, created_at')
      .single();

    if (!error && data) {
      extraTasks = [data as Task];
    }
  }

  return {
    tasks: [...otherTasks, ...nextDayTasks, ...extraTasks],
    clonedTomorrowDate,
  };
}

export async function reopenClosedTask(
  allTasks: Task[],
  userId: string,
  taskDate: string,
  taskId: string
): Promise<Task[]> {
  const dayTasks = allTasks.filter((t) => t.task_date === taskDate);
  const otherTasks = allTasks.filter((t) => t.task_date !== taskDate);

  const nextPriority = getNextPriority(dayTasks);
  const nextDayTasks = dayTasks.map((t) =>
    t.id === taskId ? { ...t, status: 'pending' as const, priority: nextPriority } : t
  );
  const merged = [...otherTasks, ...nextDayTasks];

  const supabase = getSupabaseClient();
  if (!supabase) {
    saveLocalTasks(userId, merged);
    return merged;
  }

  await supabase
    .from('tasks')
    .update({ status: 'pending', priority: nextPriority })
    .eq('id', taskId)
    .eq('user_id', userId);

  return merged;
}

export async function deleteTaskById(
  allTasks: Task[],
  userId: string,
  taskDate: string,
  taskId: string
): Promise<Task[]> {
  const remainingDay = allTasks.filter((t) => t.task_date === taskDate && t.id !== taskId);
  const otherTasks = allTasks.filter((t) => t.task_date !== taskDate);

  const { tasks: normalizedDay, changed } = normalizeDayPending(remainingDay);
  const merged = [...otherTasks, ...normalizedDay];

  const supabase = getSupabaseClient();
  if (!supabase) {
    saveLocalTasks(userId, merged);
    return merged;
  }

  await supabase.from('tasks').delete().eq('id', taskId).eq('user_id', userId);

  if (changed.length > 0) {
    await Promise.all(
      changed.map((t) =>
        supabase
          .from('tasks')
          .update({ priority: t.priority })
          .eq('id', t.id)
          .eq('user_id', userId)
      )
    );
  }

  return merged;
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
    .channel(`focusday-tasks-${userId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'tasks',
        filter: `user_id=eq.${userId}`,
      },
      () => {
        onSyncNeeded();
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
