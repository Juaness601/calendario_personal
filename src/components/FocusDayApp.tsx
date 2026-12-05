'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import type { AppUser, Task, TaskCategory, TaskStatus } from '@/types/task';
import { formatShortSpanishDate, getTodayKey, parseDateKey } from '@/lib/dates';
import {
  closeTask,
  createTaskWithPriority,
  deleteTaskById,
  fetchAllUserTasks,
  fetchCurrentUser,
  reopenClosedTask,
  reorderTasksForDay,
  signOutUser,
  subscribeToRealtimeTasks,
} from '@/lib/taskService';
import { AuthView } from './AuthView';
import { DayMenuView } from './DayMenuView';
import { MonthlyCalendarView } from './MonthlyCalendarView';

interface ToastState {
  message: string;
  actionLabel?: string;
  actionDateKey?: string;
}

export function FocusDayApp() {
  const [initializing, setInitializing] = useState(true);
  const [user, setUser] = useState<AppUser | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loadingTasks, setLoadingTasks] = useState(false);

  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);
  const [calendarMonth, setCalendarMonth] = useState<{ year: number; month: number }>(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });

  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((nextToast: ToastState) => {
    setToast(nextToast);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 4200);
  }, []);

  const loadTasksForUser = useCallback(async (userId: string) => {
    setLoadingTasks(true);
    try {
      const loaded = await fetchAllUserTasks(userId);
      setTasks(loaded);
    } catch {
      showToast({ message: 'No se pudieron sincronizar las tareas.' });
    } finally {
      setLoadingTasks(false);
    }
  }, [showToast]);

  useEffect(() => {
    let active = true;
    fetchCurrentUser()
      .then((currentUser) => {
        if (!active) return;
        setUser(currentUser);
        if (currentUser) {
          void loadTasksForUser(currentUser.id);
        }
      })
      .finally(() => {
        if (active) setInitializing(false);
      });

    return () => {
      active = false;
    };
  }, [loadTasksForUser]);

  // Realtime sync subscription when Supabase is active
  useEffect(() => {
    if (!user) return;
    const unsubscribe = subscribeToRealtimeTasks(user.id, () => {
      void fetchAllUserTasks(user.id)
        .then((fresh) => setTasks(fresh))
        .catch(() => undefined);
    });
    return unsubscribe;
  }, [user]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const selectedDayTasks = useMemo(() => {
    if (!selectedDateKey) return [];
    return tasks.filter((t) => t.task_date === selectedDateKey);
  }, [tasks, selectedDateKey]);

  function handleAuthenticated(nextUser: AppUser) {
    setUser(nextUser);
    setSelectedDateKey(null);
    void loadTasksForUser(nextUser.id);
  }

  async function handleSignOut() {
    await signOutUser();
    setUser(null);
    setTasks([]);
    setSelectedDateKey(null);
  }

  function handleJumpToToday() {
    const today = parseDateKey(getTodayKey());
    setCalendarMonth({ year: today.getFullYear(), month: today.getMonth() });
  }

  function handleSelectDate(dateKey: string) {
    const parsed = parseDateKey(dateKey);
    setCalendarMonth({ year: parsed.getFullYear(), month: parsed.getMonth() });
    setSelectedDateKey(dateKey);
  }

  async function handleCreateTask(payload: {
    title: string;
    category: TaskCategory;
    priority: number;
  }) {
    if (!user || !selectedDateKey) return;
    const updated = await createTaskWithPriority(tasks, user.id, {
      task_date: selectedDateKey,
      ...payload,
    });
    setTasks(updated);
  }

  async function handleReorderTask(activeId: string, targetId: string) {
    if (!user || !selectedDateKey) return;
    const updated = await reorderTasksForDay(tasks, user.id, selectedDateKey, activeId, targetId);
    setTasks(updated);
  }

  async function handleCloseTask(taskId: string, status: Exclude<TaskStatus, 'pending'>) {
    if (!user || !selectedDateKey) return;
    const { tasks: updated, clonedTomorrowDate } = await closeTask(
      tasks,
      user.id,
      selectedDateKey,
      taskId,
      status
    );
    setTasks(updated);

    if (status === 'moved' && clonedTomorrowDate) {
      showToast({
        message: `Movida al ${formatShortSpanishDate(clonedTomorrowDate)}`,
        actionLabel: 'Ver mañana',
        actionDateKey: clonedTomorrowDate,
      });
    } else if (status === 'completed') {
      showToast({ message: 'Tarea marcada como completa' });
    } else if (status === 'incomplete') {
      showToast({ message: 'Cerrada como incompleta' });
    }
  }

  async function handleReopenTask(taskId: string) {
    if (!user || !selectedDateKey) return;
    const updated = await reopenClosedTask(tasks, user.id, selectedDateKey, taskId);
    setTasks(updated);
  }

  async function handleDeleteTask(taskId: string) {
    if (!user || !selectedDateKey) return;
    const updated = await deleteTaskById(tasks, user.id, selectedDateKey, taskId);
    setTasks(updated);
  }

  if (initializing) {
    return (
      <div className="min-h-dvh flex items-center justify-center">
        <Loader2 className="w-5 h-5 animate-spin text-zinc-400" aria-label="Cargando FocusDay" />
      </div>
    );
  }

  if (!user) {
    return <AuthView onAuthenticated={handleAuthenticated} />;
  }

  return (
    <div className="relative min-h-dvh">
      {loadingTasks && tasks.length === 0 ? (
        <div className="min-h-dvh flex items-center justify-center">
          <Loader2 className="w-5 h-5 animate-spin text-zinc-400" aria-label="Sincronizando tareas" />
        </div>
      ) : selectedDateKey ? (
        <DayMenuView
          dateKey={selectedDateKey}
          dayTasks={selectedDayTasks}
          onBackToCalendar={() => setSelectedDateKey(null)}
          onChangeDate={handleSelectDate}
          onCreateTask={handleCreateTask}
          onReorderTask={handleReorderTask}
          onCloseTask={handleCloseTask}
          onReopenTask={handleReopenTask}
          onDeleteTask={handleDeleteTask}
        />
      ) : (
        <MonthlyCalendarView
          user={user}
          tasks={tasks}
          viewYear={calendarMonth.year}
          viewMonth={calendarMonth.month}
          onChangeMonth={(year, month) => setCalendarMonth({ year, month })}
          onJumpToToday={handleJumpToToday}
          onSelectDate={handleSelectDate}
          onSignOut={handleSignOut}
        />
      )}

      {/* Calm non-intrusive toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed left-1/2 -translate-x-1/2 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] sm:bottom-8 z-40 px-4 py-2.5 rounded-2xl bg-zinc-900 text-white text-xs font-medium shadow-lg flex items-center gap-3 whitespace-nowrap"
        >
          <span>{toast.message}</span>
          {toast.actionLabel && toast.actionDateKey && (
            <button
              type="button"
              onClick={() => {
                handleSelectDate(toast.actionDateKey!);
                setToast(null);
              }}
              className="text-amber-300 hover:text-amber-200 underline underline-offset-2 cursor-pointer"
            >
              {toast.actionLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
