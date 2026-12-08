'use client';

import { useMemo } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Cloud,
  HardDrive,
  LogOut,
  RefreshCw,
} from 'lucide-react';
import type { AppUser, Task } from '@/types/task';
import {
  formatFullSpanishDate,
  formatMonthYearSpanish,
  getMonthGridDays,
  getTodayKey,
  WEEKDAY_HEADERS,
} from '@/lib/dates';
import { getSortedPending } from '@/lib/priority';
import { isSupabaseConfigured } from '@/lib/supabase';
import { AgendaJLogo } from './AgendaJLogo';

interface MonthlyCalendarViewProps {
  user: AppUser;
  tasks: Task[];
  viewYear: number;
  viewMonth: number; // 0..11
  syncing?: boolean;
  onManualSync?: () => void;
  onChangeMonth: (year: number, month: number) => void;
  onJumpToToday: () => void;
  onSelectDate: (dateKey: string) => void;
  onSignOut: () => void;
}

interface DaySummary {
  pending: number;
  completed: number;
  total: number;
}

export function MonthlyCalendarView({
  user,
  tasks,
  viewYear,
  viewMonth,
  syncing = false,
  onManualSync,
  onChangeMonth,
  onJumpToToday,
  onSelectDate,
  onSignOut,
}: MonthlyCalendarViewProps) {
  const todayKey = getTodayKey();
  const todayDate = new Date();
  const isViewingCurrentMonth =
    viewYear === todayDate.getFullYear() && viewMonth === todayDate.getMonth();

  const cells = useMemo(() => getMonthGridDays(viewYear, viewMonth), [viewYear, viewMonth]);

  const summariesByDate = useMemo(() => {
    const map = new Map<string, DaySummary>();
    for (const task of tasks) {
      const current = map.get(task.task_date) ?? { pending: 0, completed: 0, total: 0 };
      current.total += 1;
      if (task.status === 'pending') {
        current.pending += 1;
      } else if (task.status === 'completed') {
        current.completed += 1;
      }
      map.set(task.task_date, current);
    }
    return map;
  }, [tasks]);

  const todayTasks = useMemo(
    () => tasks.filter((t) => t.task_date === todayKey),
    [tasks, todayKey]
  );
  const todayPending = useMemo(() => getSortedPending(todayTasks), [todayTasks]);
  const todayFocus = todayPending[0] ?? null;

  function goPrevMonth() {
    if (viewMonth === 0) {
      onChangeMonth(viewYear - 1, 11);
    } else {
      onChangeMonth(viewYear, viewMonth - 1);
    }
  }

  function goNextMonth() {
    if (viewMonth === 11) {
      onChangeMonth(viewYear + 1, 0);
    } else {
      onChangeMonth(viewYear, viewMonth + 1);
    }
  }

  return (
    <div className="min-h-dvh flex flex-col">
      {/* Top App Bar */}
      <header className="w-full max-w-2xl mx-auto px-4 sm:px-6 pt-5 pb-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <AgendaJLogo size={38} className="shrink-0 rounded-xl shadow-xs" />
          <div className="min-w-0">
            <h1 className="text-base font-semibold tracking-tight text-zinc-900 leading-tight">
              AgendaJ
            </h1>
            <div className="flex items-center gap-1.5 text-[11px] text-zinc-500">
              {isSupabaseConfigured ? (
                <>
                  <Cloud className="w-3 h-3 text-emerald-600 shrink-0" />
                  <span className="truncate">Sincronizado</span>
                </>
              ) : (
                <>
                  <HardDrive className="w-3 h-3 text-amber-600 shrink-0" />
                  <span className="truncate">Modo local</span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 min-w-0">
          <span
            title={`@${user.username}`}
            className="hidden sm:inline-block text-xs text-zinc-500 truncate max-w-[180px]"
          >
            @{user.displayName}
          </span>
          {isSupabaseConfigured && onManualSync && (
            <button
              type="button"
              onClick={onManualSync}
              disabled={syncing}
              aria-label="Sincronizar ahora"
              title="Sincronizar con la nube"
              className="w-9 h-9 rounded-xl border border-[#E7E5E0] bg-white flex items-center justify-center text-zinc-600 hover:bg-[#F1EFEA] hover:text-zinc-900 transition-colors cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
            </button>
          )}
          <button
            type="button"
            onClick={onSignOut}
            aria-label="Cerrar sesión"
            className="h-9 px-3 rounded-xl border border-[#E7E5E0] bg-white text-xs font-medium text-zinc-700 hover:bg-[#F1EFEA] hover:text-zinc-900 transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Salir</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-2xl mx-auto px-4 sm:px-6 pt-2 pb-10 flex flex-col gap-5">
        {!isSupabaseConfigured && (
          <div
            role="status"
            className="rounded-2xl border border-amber-200/90 bg-amber-50/80 px-4 py-3 text-xs text-amber-950 leading-relaxed"
          >
            <strong className="font-semibold">Modo local (solo este dispositivo):</strong> tus
            tareas y cuenta se guardan en este navegador y no se sincronizan entre PC y celular.
            Configura <code className="font-mono text-[11px]">NEXT_PUBLIC_SUPABASE_URL</code> y{' '}
            <code className="font-mono text-[11px]">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> en Vercel
            y vuelve a desplegar para activar la sincronización en la nube.
          </div>
        )}

        {/* Calendar Surface */}
        <section
          aria-label="Calendario mensual"
          className="surface-card rounded-3xl p-4 sm:p-6"
        >
          {/* Month Navigation */}
          <div className="flex items-center justify-between gap-2 mb-5">
            <h2 className="text-lg sm:text-xl font-semibold tracking-tight text-zinc-900">
              {formatMonthYearSpanish(viewYear, viewMonth)}
            </h2>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onJumpToToday}
                className={`h-9 px-3.5 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                  isViewingCurrentMonth
                    ? 'bg-[#F1EFEA] text-zinc-700 hover:bg-[#EAE7E0]'
                    : 'bg-zinc-900 text-white hover:bg-zinc-800'
                }`}
              >
                Hoy
              </button>
              <button
                type="button"
                onClick={goPrevMonth}
                aria-label="Mes anterior"
                className="w-9 h-9 rounded-xl border border-[#E7E5E0] bg-white flex items-center justify-center text-zinc-700 hover:bg-[#F8F7F4] transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={goNextMonth}
                aria-label="Mes siguiente"
                className="w-9 h-9 rounded-xl border border-[#E7E5E0] bg-white flex items-center justify-center text-zinc-700 hover:bg-[#F8F7F4] transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Weekday Header Row */}
          <div className="grid grid-cols-7 mb-2">
            {WEEKDAY_HEADERS.map((label) => (
              <div
                key={label}
                className="text-center text-[11px] font-medium text-zinc-500 py-1.5 select-none"
              >
                {label}
              </div>
            ))}
          </div>

          {/* Day Grid */}
          <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
            {cells.map((cell) => {
              const summary = summariesByDate.get(cell.dateKey);
              const hasTasks = Boolean(summary && summary.total > 0);
              const hasPending = Boolean(summary && summary.pending > 0);
              const allDone = Boolean(summary && summary.total > 0 && summary.pending === 0);

              const ariaSummary = !hasTasks
                ? 'sin tareas'
                : hasPending
                  ? `${summary?.pending} pendientes`
                  : 'todas las tareas cerradas';

              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  onClick={() => onSelectDate(cell.dateKey)}
                  aria-label={`${formatFullSpanishDate(cell.dateKey)}, ${ariaSummary}`}
                  className={`group relative flex flex-col items-center justify-center h-13 sm:h-16 rounded-2xl transition-all cursor-pointer ${
                    cell.isToday
                      ? 'bg-[#F1EFEA] hover:bg-[#EAE7E0]'
                      : cell.inCurrentMonth
                        ? 'hover:bg-[#F8F7F4] active:bg-[#F1EFEA]'
                        : 'opacity-40 hover:opacity-75 hover:bg-[#F8F7F4]'
                  }`}
                >
                  <span
                    className={`w-8 h-8 flex items-center justify-center rounded-full text-sm tabular-nums transition-colors ${
                      cell.isToday
                        ? 'bg-zinc-900 text-white font-semibold'
                        : cell.inCurrentMonth
                          ? 'text-zinc-900 font-medium group-hover:bg-white'
                          : 'text-zinc-500 font-normal'
                    }`}
                  >
                    {cell.dayNumber}
                  </span>

                  {/* Status dot under day number */}
                  <span className="h-2.5 flex items-center justify-center gap-1 mt-0.5">
                    {hasPending && (
                      <span
                        className="w-1.5 h-1.5 rounded-full bg-amber-500"
                        aria-hidden="true"
                      />
                    )}
                    {allDone && (
                      <span
                        className="w-1.5 h-1.5 rounded-full bg-emerald-500"
                        aria-hidden="true"
                      />
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Discreet Legend */}
          <div className="mt-5 pt-4 border-t border-[#E7E5E0] flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-500">
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-amber-500" aria-hidden="true" />
                <span>Con pendientes</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500" aria-hidden="true" />
                <span>Día completado</span>
              </span>
            </div>
            <span className="text-[11px] text-zinc-400">Toca un día para abrir tu lista</span>
          </div>
        </section>

        {/* Quiet Quick-Access Strip for Today */}
        <button
          type="button"
          onClick={() => onSelectDate(todayKey)}
          className="surface-card rounded-2xl p-4 sm:px-5 flex items-center justify-between gap-4 text-left hover:border-[#D4D1C9] active:scale-[0.995] transition-all cursor-pointer"
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-zinc-500">
              <span className="font-medium text-zinc-900">Hoy</span>
              <span aria-hidden="true">·</span>
              <span className="truncate">{formatFullSpanishDate(todayKey)}</span>
            </div>
            {todayFocus ? (
              <p className="mt-1 text-sm font-medium text-zinc-900 truncate">
                <span className="tabular-nums text-zinc-500 mr-1.5">#1</span>
                {todayFocus.title}
              </p>
            ) : (
              <p className="mt-1 text-sm text-zinc-600">
                {todayTasks.length > 0
                  ? 'Todas tus tareas de hoy están cerradas.'
                  : 'Sin tareas aún. Toca para definir tu prioridad #1.'}
              </p>
            )}
          </div>

          <span className="shrink-0 inline-flex items-center gap-1 text-xs font-medium text-zinc-900 bg-[#F1EFEA] px-3 py-2 rounded-xl">
            <span>Abrir</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </button>
      </main>
    </div>
  );
}
