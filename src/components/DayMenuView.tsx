'use client';

import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  GripVertical,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import {
  CATEGORIES,
  CATEGORY_MAP,
  type CategoryFilter,
  type Task,
  type TaskCategory,
  type TaskStatus,
} from '@/types/task';
import { addDays, formatFullSpanishDate, getTodayKey } from '@/lib/dates';
import { getSortedClosed, getSortedPending } from '@/lib/priority';
import { NewTaskModal } from './NewTaskModal';

interface DayMenuViewProps {
  dateKey: string;
  dayTasks: Task[];
  onBackToCalendar: () => void;
  onChangeDate: (nextDateKey: string) => void;
  onCreateTask: (payload: {
    title: string;
    category: TaskCategory;
    priority: number;
  }) => Promise<void>;
  onReorderTask: (activeId: string, targetId: string) => Promise<void>;
  onCloseTask: (taskId: string, status: Exclude<TaskStatus, 'pending'>) => Promise<void>;
  onReopenTask: (taskId: string) => Promise<void>;
  onDeleteTask: (taskId: string) => Promise<void>;
}

export function DayMenuView({
  dateKey,
  dayTasks,
  onBackToCalendar,
  onChangeDate,
  onCreateTask,
  onReorderTask,
  onCloseTask,
  onReopenTask,
  onDeleteTask,
}: DayMenuViewProps) {
  const [selectedFilter, setSelectedFilter] = useState<CategoryFilter>('todas');
  const [closedExpanded, setClosedExpanded] = useState<boolean>(true);
  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  const todayKey = getTodayKey();
  const isToday = dateKey === todayKey;
  const fullDateLabel = formatFullSpanishDate(dateKey);

  const allPending = useMemo(() => getSortedPending(dayTasks), [dayTasks]);
  const allClosed = useMemo(() => getSortedClosed(dayTasks), [dayTasks]);

  const visiblePending = useMemo(() => {
    if (selectedFilter === 'todas') return allPending;
    return allPending.filter((t) => t.category === selectedFilter);
  }, [allPending, selectedFilter]);

  const visibleClosed = useMemo(() => {
    if (selectedFilter === 'todas') return allClosed;
    return allClosed.filter((t) => t.category === selectedFilter);
  }, [allClosed, selectedFilter]);

  const pendingCountsByCategory = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const task of allPending) {
      counts[task.category] = (counts[task.category] ?? 0) + 1;
    }
    return counts;
  }, [allPending]);

  const totalCount = dayTasks.length;
  const completedCount = dayTasks.filter((t) => t.status === 'completed').length;
  const progressPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const focusTask =
    visiblePending.length > 0 && visiblePending[0].priority === 1 ? visiblePending[0] : null;
  const secondaryPending = focusTask ? visiblePending.slice(1) : visiblePending;

  async function handleStepMove(taskId: string, direction: 'up' | 'down') {
    const idx = allPending.findIndex((t) => t.id === taskId);
    if (idx === -1) return;
    const neighborIndex = direction === 'up' ? idx - 1 : idx + 1;
    if (neighborIndex < 0 || neighborIndex >= allPending.length) return;
    await onReorderTask(taskId, allPending[neighborIndex].id);
  }

  function handleDragStart(event: React.DragEvent<HTMLElement>, taskId: string) {
    setDraggedId(taskId);
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', taskId);
  }

  function handleDragOver(event: React.DragEvent<HTMLElement>, targetId: string) {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    if (dragOverId !== targetId) {
      setDragOverId(targetId);
    }
  }

  async function handleDrop(event: React.DragEvent<HTMLElement>, targetId: string) {
    event.preventDefault();
    const sourceId = draggedId ?? event.dataTransfer.getData('text/plain');
    setDraggedId(null);
    setDragOverId(null);
    if (sourceId && sourceId !== targetId) {
      await onReorderTask(sourceId, targetId);
    }
  }

  function handleDragEnd() {
    setDraggedId(null);
    setDragOverId(null);
  }

  const defaultModalCategory: TaskCategory =
    selectedFilter === 'todas' ? 'cosas_importantes' : selectedFilter;

  return (
    <div className="min-h-dvh flex flex-col">
      {/* Header */}
      <header className="w-full max-w-2xl mx-auto px-4 sm:px-6 pt-5 pb-4">
        <div className="flex items-center justify-between gap-2 mb-4">
          <button
            type="button"
            onClick={onBackToCalendar}
            className="h-9 px-3 -ml-1.5 rounded-xl text-sm font-medium text-zinc-700 hover:bg-[#F1EFEA] hover:text-zinc-900 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Calendario</span>
          </button>

          <div className="flex items-center gap-1">
            {!isToday && (
              <button
                type="button"
                onClick={() => onChangeDate(todayKey)}
                className="h-8 px-2.5 rounded-lg text-xs font-medium text-zinc-600 hover:bg-[#F1EFEA] hover:text-zinc-900 transition-colors cursor-pointer"
              >
                Hoy
              </button>
            )}
            <button
              type="button"
              onClick={() => onChangeDate(addDays(dateKey, -1))}
              aria-label="Día anterior"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-500 hover:bg-[#F1EFEA] hover:text-zinc-900 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onChangeDate(addDays(dateKey, 1))}
              aria-label="Día siguiente"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-500 hover:bg-[#F1EFEA] hover:text-zinc-900 transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <div className="flex items-center gap-2.5 min-w-0">
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-zinc-900">
              {fullDateLabel}
            </h1>
            {isToday && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#F1EFEA] text-[11px] font-medium text-zinc-700">
                Hoy
              </span>
            )}
          </div>

          <span className="text-xs font-medium text-zinc-500 tabular-nums shrink-0">
            {completedCount}/{totalCount} completadas
          </span>
        </div>

        {/* Subtle 3px progress hairline */}
        <div
          aria-hidden="true"
          className="mt-3 h-1 w-full rounded-full bg-[#ECEAE4] overflow-hidden"
        >
          <div
            className="h-full rounded-full bg-emerald-500 transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </header>

      {/* Horizontal Category Filter Pills */}
      <nav
        aria-label="Filtrar por categoría"
        className="w-full max-w-2xl mx-auto px-4 sm:px-6 pb-4"
      >
        <div className="pills-scroll flex items-center gap-2 overflow-x-auto py-0.5 -mx-1 px-1">
          <button
            type="button"
            onClick={() => setSelectedFilter('todas')}
            aria-pressed={selectedFilter === 'todas'}
            className={`shrink-0 h-9 px-3.5 rounded-full border text-xs font-medium transition-all inline-flex items-center gap-1.5 cursor-pointer ${
              selectedFilter === 'todas'
                ? 'bg-zinc-900 text-white border-zinc-900 shadow-xs'
                : 'bg-white text-zinc-700 border-[#E7E5E0] hover:bg-[#F1EFEA]'
            }`}
          >
            <span>Todas</span>
            {allPending.length > 0 && (
              <span
                className={`tabular-nums text-[11px] ${
                  selectedFilter === 'todas' ? 'text-zinc-300' : 'text-zinc-400'
                }`}
              >
                {allPending.length}
              </span>
            )}
          </button>

          {CATEGORIES.map((cat) => {
            const active = selectedFilter === cat.id;
            const count = pendingCountsByCategory[cat.id] ?? 0;

            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedFilter(cat.id)}
                aria-pressed={active}
                className={`shrink-0 h-9 px-3.5 rounded-full border text-xs font-medium transition-all inline-flex items-center gap-2 cursor-pointer ${
                  active
                    ? `${cat.pillActiveBg} ${cat.pillActiveText} ${cat.pillActiveBorder} shadow-xs`
                    : 'bg-white text-zinc-700 border-[#E7E5E0] hover:bg-[#F1EFEA]'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    active ? 'bg-current opacity-90' : cat.dotColor
                  }`}
                  aria-hidden="true"
                />
                <span>{cat.label}</span>
                {count > 0 && (
                  <span
                    className={`tabular-nums text-[11px] ${
                      active ? 'opacity-80' : 'text-zinc-400'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Master Strict Priority Task List */}
      <main className="flex-1 w-full max-w-2xl mx-auto px-4 sm:px-6 pb-28 space-y-5">
        {/* Empty states */}
        {visiblePending.length === 0 && (
          <section className="surface-card rounded-3xl p-8 text-center">
            {totalCount === 0 ? (
              <>
                <p className="text-base font-medium text-zinc-900">Tu día está despejado</p>
                <p className="mt-1.5 text-sm text-zinc-500 max-w-[34ch] mx-auto leading-relaxed">
                  Agrega tu primera tarea con el botón{' '}
                  <span className="font-semibold text-zinc-800">+</span> para definir tu Enfoque
                  Principal #1.
                </p>
                <button
                  type="button"
                  onClick={() => setModalOpen(true)}
                  className="mt-5 h-10 px-4 rounded-xl bg-zinc-900 text-white text-sm font-medium inline-flex items-center gap-1.5 hover:bg-zinc-800 transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Agregar prioridad #1</span>
                </button>
              </>
            ) : allPending.length === 0 ? (
              <>
                <div className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-3">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <p className="text-base font-medium text-zinc-900">Día cerrado</p>
                <p className="mt-1 text-sm text-zinc-500">
                  No quedan tareas pendientes para esta fecha.
                </p>
              </>
            ) : (
              <>
                <p className="text-base font-medium text-zinc-900">
                  Sin pendientes en esta categoría
                </p>
                <p className="mt-1 text-sm text-zinc-500">
                  Tus otras prioridades siguen visibles en la vista general.
                </p>
                <button
                  type="button"
                  onClick={() => setSelectedFilter('todas')}
                  className="mt-4 h-9 px-4 rounded-xl border border-[#E7E5E0] bg-[#FAF9F7] text-xs font-medium text-zinc-800 hover:bg-[#F1EFEA] transition-colors cursor-pointer"
                >
                  Ver todas las prioridades
                </button>
              </>
            )}
          </section>
        )}

        {/* Focus Mode Card (#1) */}
        {focusTask && (
          <section aria-label="Enfoque Principal #1">
            {(() => {
              const cat = CATEGORY_MAP[focusTask.category];
              const globalIdx = allPending.findIndex((t) => t.id === focusTask.id);
              const canMoveDown = globalIdx < allPending.length - 1;
              const isDropTarget = dragOverId === focusTask.id && draggedId !== focusTask.id;

              return (
                <article
                  draggable={allPending.length > 1}
                  onDragStart={(e) => handleDragStart(e, focusTask.id)}
                  onDragOver={(e) => handleDragOver(e, focusTask.id)}
                  onDrop={(e) => handleDrop(e, focusTask.id)}
                  onDragEnd={handleDragEnd}
                  className={`focus-card rounded-3xl p-4 sm:p-5 transition-all ${
                    draggedId === focusTask.id ? 'opacity-50' : ''
                  } ${isDropTarget ? 'ring-4 ring-zinc-900/15 scale-[1.005]' : ''}`}
                >
                  <div className="flex gap-3.5">
                    {/* Inset rounded category side bar */}
                    <div
                      className={`w-1.5 rounded-full shrink-0 my-0.5 ${cat.barColor}`}
                      aria-hidden="true"
                    />

                    <div className="flex-1 min-w-0">
                      {/* Metadata & Reorder Row */}
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <div className="flex flex-wrap items-center gap-2 min-w-0">
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-zinc-900 text-white text-[11px] font-semibold tracking-tight tabular-nums">
                            Enfoque Principal #1
                          </span>
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-medium ${cat.badgeBg} ${cat.badgeText} ${cat.badgeBorder}`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${cat.dotColor}`}
                              aria-hidden="true"
                            />
                            <span className="truncate max-w-[180px] sm:max-w-none">
                              {cat.label}
                            </span>
                          </span>
                        </div>

                        {allPending.length > 1 && (
                          <div className="flex items-center gap-0.5 shrink-0">
                            <span
                              title="Arrastra para reordenar"
                              className="hidden sm:flex w-8 h-8 items-center justify-center rounded-lg text-zinc-400 cursor-grab active:cursor-grabbing hover:bg-[#F1EFEA] hover:text-zinc-700"
                            >
                              <GripVertical className="w-4 h-4" />
                            </span>
                            <button
                              type="button"
                              onClick={() => handleStepMove(focusTask.id, 'down')}
                              disabled={!canMoveDown}
                              aria-label="Bajar prioridad de esta tarea"
                              className="w-8 h-8 flex items-center justify-center rounded-lg text-zinc-500 hover:bg-[#F1EFEA] hover:text-zinc-900 disabled:opacity-30 transition-colors cursor-pointer"
                            >
                              <ChevronDown className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Focus Task Title */}
                      <h2 className="text-lg sm:text-xl font-semibold text-zinc-900 leading-snug break-words">
                        {focusTask.title}
                      </h2>

                      {/* 3 Direct Closure Actions */}
                      <div className="mt-4 pt-3.5 border-t border-[#F1EFEA] flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onCloseTask(focusTask.id, 'completed')}
                          className="flex-1 sm:flex-none min-h-10 px-4 rounded-xl bg-emerald-600 text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:bg-emerald-700 active:scale-[0.98] transition-all cursor-pointer"
                        >
                          <Check className="w-4 h-4" />
                          <span>Completa</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onCloseTask(focusTask.id, 'incomplete')}
                          className="min-h-10 px-3.5 rounded-xl border border-[#E7E5E0] bg-white text-zinc-700 text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:bg-rose-50 hover:text-rose-800 hover:border-rose-200 transition-colors cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Incompleta</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onCloseTask(focusTask.id, 'moved')}
                          className="min-h-10 px-3.5 rounded-xl border border-[#E7E5E0] bg-white text-zinc-700 text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:bg-amber-50 hover:text-amber-900 hover:border-amber-200 transition-colors cursor-pointer"
                        >
                          <ArrowRight className="w-3.5 h-3.5" />
                          <span>Continuar mañana</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })()}
          </section>
        )}

        {/* Strict Ordered Pending List (#2..#N) */}
        {secondaryPending.length > 0 && (
          <section aria-label="Siguientes prioridades" className="space-y-3">
            {secondaryPending.map((task) => {
              const cat = CATEGORY_MAP[task.category];
              const globalIdx = allPending.findIndex((t) => t.id === task.id);
              const canMoveUp = globalIdx > 0;
              const canMoveDown = globalIdx < allPending.length - 1;
              const isDropTarget = dragOverId === task.id && draggedId !== task.id;

              return (
                <article
                  key={task.id}
                  draggable={allPending.length > 1}
                  onDragStart={(e) => handleDragStart(e, task.id)}
                  onDragOver={(e) => handleDragOver(e, task.id)}
                  onDrop={(e) => handleDrop(e, task.id)}
                  onDragEnd={handleDragEnd}
                  className={`surface-card rounded-2xl p-3.5 sm:p-4 transition-all ${
                    draggedId === task.id ? 'opacity-45' : ''
                  } ${isDropTarget ? 'ring-2 ring-zinc-900/25 bg-[#FAF9F7]' : ''}`}
                >
                  <div className="flex gap-3">
                    {/* Inset category side bar */}
                    <div
                      className={`w-1 rounded-full shrink-0 my-0.5 ${cat.barColor}`}
                      aria-hidden="true"
                    />

                    <div className="flex-1 min-w-0">
                      {/* Top row: Priority # + Category Badge + Reorder Controls */}
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="flex flex-wrap items-center gap-2 min-w-0">
                          <span className="inline-flex items-center justify-center h-6 min-w-8 px-2 rounded-lg bg-[#F1EFEA] text-zinc-900 text-xs font-semibold tabular-nums">
                            #{task.priority}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-medium ${cat.badgeBg} ${cat.badgeText} ${cat.badgeBorder}`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${cat.dotColor}`}
                              aria-hidden="true"
                            />
                            <span className="truncate max-w-[175px] sm:max-w-none">
                              {cat.label}
                            </span>
                          </span>
                        </div>

                        <div className="flex items-center gap-0.5 shrink-0">
                          <span
                            title="Arrastra para reordenar"
                            className="hidden sm:flex w-8 h-8 items-center justify-center rounded-lg text-zinc-400 cursor-grab active:cursor-grabbing hover:bg-[#F1EFEA] hover:text-zinc-700"
                          >
                            <GripVertical className="w-4 h-4" />
                          </span>
                          <button
                            type="button"
                            onClick={() => handleStepMove(task.id, 'up')}
                            disabled={!canMoveUp}
                            aria-label={`Subir prioridad de ${task.title}`}
                            className="w-8 h-8 flex items-center justify-center rounded-lg text-zinc-500 hover:bg-[#F1EFEA] hover:text-zinc-900 disabled:opacity-25 transition-colors cursor-pointer"
                          >
                            <ChevronUp className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleStepMove(task.id, 'down')}
                            disabled={!canMoveDown}
                            aria-label={`Bajar prioridad de ${task.title}`}
                            className="w-8 h-8 flex items-center justify-center rounded-lg text-zinc-500 hover:bg-[#F1EFEA] hover:text-zinc-900 disabled:opacity-25 transition-colors cursor-pointer"
                          >
                            <ChevronDown className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* Task Title */}
                      <p className="text-[15px] font-medium text-zinc-900 leading-snug break-words">
                        {task.title}
                      </p>

                      {/* 3 Closure Buttons */}
                      <div className="mt-3 pt-2.5 border-t border-[#F4F2ED] flex flex-wrap items-center gap-1.5 sm:gap-2">
                        <button
                          type="button"
                          onClick={() => onCloseTask(task.id, 'completed')}
                          className="h-9 px-3 rounded-xl border border-emerald-200/80 bg-emerald-50/70 text-emerald-800 text-xs font-medium inline-flex items-center gap-1.5 hover:bg-emerald-600 hover:text-white hover:border-emerald-600 transition-colors cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Completa</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onCloseTask(task.id, 'incomplete')}
                          className="h-9 px-3 rounded-xl border border-[#E7E5E0] bg-white text-zinc-600 text-xs font-medium inline-flex items-center gap-1.5 hover:bg-rose-50 hover:text-rose-800 hover:border-rose-200 transition-colors cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Incompleta</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onCloseTask(task.id, 'moved')}
                          className="h-9 px-3 rounded-xl border border-[#E7E5E0] bg-white text-zinc-600 text-xs font-medium inline-flex items-center gap-1.5 hover:bg-amber-50 hover:text-amber-900 hover:border-amber-200 transition-colors cursor-pointer"
                        >
                          <ArrowRight className="w-3.5 h-3.5" />
                          <span>Continuar mañana</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        )}

        {/* Collapsible Completed / Closed Section */}
        {visibleClosed.length > 0 && (
          <section
            aria-label="Completadas y cerradas"
            className="pt-2"
          >
            <button
              type="button"
              onClick={() => setClosedExpanded((prev) => !prev)}
              aria-expanded={closedExpanded}
              className="w-full flex items-center justify-between py-2.5 px-1 text-xs font-medium text-zinc-500 hover:text-zinc-800 transition-colors cursor-pointer"
            >
              <span className="tabular-nums">
                Completadas / Cerradas ({visibleClosed.length})
              </span>
              {closedExpanded ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>

            {closedExpanded && (
              <div className="space-y-2 mt-1">
                {visibleClosed.map((task) => {
                  const cat = CATEGORY_MAP[task.category];
                  const statusLabel =
                    task.status === 'completed'
                      ? 'Completa'
                      : task.status === 'incomplete'
                        ? 'Incompleta'
                        : 'Movida a mañana';
                  const statusBadgeStyle =
                    task.status === 'completed'
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200/70'
                      : task.status === 'moved'
                        ? 'bg-amber-50 text-amber-900 border-amber-200/70'
                        : 'bg-[#ECEAE4] text-zinc-600 border-[#DFDDD6]';

                  return (
                    <article
                      key={task.id}
                      className="rounded-2xl border border-[#E7E5E0]/90 bg-[#F4F2EC]/70 px-3.5 py-3 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <span
                          className={`w-1.5 h-1.5 rounded-full mt-2 shrink-0 ${cat.dotColor} opacity-70`}
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <p
                            className={`text-sm leading-snug break-words ${
                              task.status === 'completed'
                                ? 'line-through text-zinc-500'
                                : 'text-zinc-600'
                            }`}
                          >
                            {task.title}
                          </p>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-medium ${statusBadgeStyle}`}
                            >
                              {statusLabel}
                            </span>
                            <span className="text-[11px] text-zinc-500">{cat.label}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onReopenTask(task.id)}
                          title="Volver a pendientes"
                          aria-label={`Restaurar ${task.title}`}
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-500 hover:bg-white hover:text-zinc-900 transition-colors cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteTask(task.id)}
                          title="Eliminar tarea"
                          aria-label={`Eliminar ${task.title}`}
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-400 hover:bg-rose-50 hover:text-rose-700 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </main>

      {/* Floating New Task Button (+) */}
      <button
        type="button"
        onClick={() => setModalOpen(true)}
        aria-label="Nueva tarea"
        className="fab-shadow fixed right-5 sm:right-8 bottom-[calc(1.25rem+env(safe-area-inset-bottom))] sm:bottom-8 z-30 w-14 h-14 rounded-full bg-zinc-900 text-white flex items-center justify-center hover:bg-zinc-800 active:scale-95 transition-all cursor-pointer"
      >
        <Plus className="w-6 h-6" />
      </button>

      {/* New Task Modal / Drawer */}
      <NewTaskModal
        open={modalOpen}
        dateLabel={fullDateLabel}
        pendingCount={allPending.length}
        defaultCategory={defaultModalCategory}
        onClose={() => setModalOpen(false)}
        onSubmit={onCreateTask}
      />
    </div>
  );
}
