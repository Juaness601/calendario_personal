import type { Task, TaskStatus } from '@/types/task';

/**
 * Returns pending tasks for a date strictly sorted by priority ascending (tie-broken by created_at).
 */
export function getSortedPending(tasks: Task[]): Task[] {
  return tasks
    .filter((t) => t.status === 'pending')
    .sort((a, b) => a.priority - b.priority || a.created_at.localeCompare(b.created_at));
}

/**
 * Returns closed tasks (completed, incomplete, moved) for a date sorted by most recent closure/priority.
 */
export function getSortedClosed(tasks: Task[]): Task[] {
  return tasks
    .filter((t) => t.status !== 'pending')
    .sort((a, b) => a.priority - b.priority || b.created_at.localeCompare(a.created_at));
}

/**
 * Normalizes pending task priorities for a single date so they are contiguous 1..N.
 * Returns the full updated day array plus only the tasks whose priority changed.
 */
export function normalizeDayPending(dayTasks: Task[]): {
  tasks: Task[];
  changed: Task[];
} {
  const pending = getSortedPending(dayTasks);
  const closed = dayTasks.filter((t) => t.status !== 'pending');
  const changed: Task[] = [];

  const normalizedPending = pending.map((task, idx) => {
    const nextPriority = idx + 1;
    if (task.priority !== nextPriority) {
      const updated = { ...task, priority: nextPriority };
      changed.push(updated);
      return updated;
    }
    return task;
  });

  return {
    tasks: [...normalizedPending, ...closed],
    changed,
  };
}

/**
 * Computes the next available priority (1..N+1) for a date's pending tasks.
 */
export function getNextPriority(dayTasks: Task[]): number {
  return dayTasks.filter((t) => t.status === 'pending').length + 1;
}

/**
 * Inserts a new pending task at desiredPriority (1..N+1), shifting existing pending tasks >= desiredPriority down by +1.
 */
export function insertPendingAtPriority(
  dayTasks: Task[],
  newTask: Task,
  desiredPriority: number
): {
  tasks: Task[];
  shiftedExisting: Task[];
  inserted: Task;
} {
  const pending = getSortedPending(dayTasks);
  const closed = dayTasks.filter((t) => t.status !== 'pending');

  const clampedPriority = Math.max(1, Math.min(desiredPriority, pending.length + 1));
  const inserted: Task = { ...newTask, priority: clampedPriority, status: 'pending' };

  const nextPending: Task[] = [];
  const shiftedExisting: Task[] = [];

  for (let i = 0; i < pending.length; i++) {
    const pos = i + 1;
    if (pos === clampedPriority) {
      nextPending.push(inserted);
    }
    const task = pending[i];
    const targetPriority = pos >= clampedPriority ? pos + 1 : pos;
    if (task.priority !== targetPriority) {
      const updated = { ...task, priority: targetPriority };
      shiftedExisting.push(updated);
      nextPending.push(updated);
    } else {
      nextPending.push(task);
    }
  }

  if (clampedPriority > pending.length) {
    nextPending.push(inserted);
  }

  return {
    tasks: [...nextPending, ...closed],
    shiftedExisting,
    inserted,
  };
}

/**
 * Reorders pending tasks by moving activeId to the position of targetId (or delta offset),
 * returning strictly contiguous 1..N priorities.
 */
export function movePendingTask(
  dayTasks: Task[],
  activeId: string,
  targetId: string
): {
  tasks: Task[];
  changed: Task[];
} {
  const pending = getSortedPending(dayTasks);
  const closed = dayTasks.filter((t) => t.status !== 'pending');

  const fromIndex = pending.findIndex((t) => t.id === activeId);
  const toIndex = pending.findIndex((t) => t.id === targetId);

  if (fromIndex === -1 || toIndex === -1 || fromIndex === toIndex) {
    return { tasks: dayTasks, changed: [] };
  }

  const reordered = [...pending];
  const [moved] = reordered.splice(fromIndex, 1);
  reordered.splice(toIndex, 0, moved);

  const changed: Task[] = [];
  const numbered = reordered.map((task, idx) => {
    const nextPriority = idx + 1;
    if (task.priority !== nextPriority) {
      const updated = { ...task, priority: nextPriority };
      changed.push(updated);
      return updated;
    }
    return task;
  });

  return {
    tasks: [...numbered, ...closed],
    changed,
  };
}

/**
 * Transitions a task to a closed status and renumbers remaining pending tasks 1..N.
 */
export function applyTaskClosure(
  dayTasks: Task[],
  taskId: string,
  nextStatus: Exclude<TaskStatus, 'pending'>
): {
  tasks: Task[];
  updatedTask: Task | null;
  renumbered: Task[];
} {
  let updatedTask: Task | null = null;
  const withStatus = dayTasks.map((t) => {
    if (t.id === taskId) {
      updatedTask = { ...t, status: nextStatus };
      return updatedTask;
    }
    return t;
  });

  if (!updatedTask) {
    return { tasks: dayTasks, updatedTask: null, renumbered: [] };
  }

  const { tasks, changed } = normalizeDayPending(withStatus);
  return { tasks, updatedTask, renumbered: changed };
}
