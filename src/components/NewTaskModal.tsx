'use client';

import { useEffect, useRef, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { CATEGORIES, type TaskCategory } from '@/types/task';

interface NewTaskModalProps {
  open: boolean;
  dateLabel: string;
  pendingCount: number;
  defaultCategory?: TaskCategory;
  onClose: () => void;
  onSubmit: (payload: {
    title: string;
    category: TaskCategory;
    priority: number;
  }) => Promise<void> | void;
}

export function NewTaskModal({
  open,
  dateLabel,
  pendingCount,
  defaultCategory = 'cosas_importantes',
  onClose,
  onSubmit,
}: NewTaskModalProps) {
  const nextAvailable = pendingCount + 1;
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<TaskCategory>(defaultCategory);
  const [priority, setPriority] = useState<number>(nextAvailable);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setTitle('');
    setCategory(defaultCategory);
    setPriority(pendingCount + 1);
    setError(null);
    setSaving(false);

    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 40);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, pendingCount, defaultCategory, onClose]);

  if (!open) return null;

  async function handleFormSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleaned = title.trim();
    if (!cleaned) {
      setError('Escribe un título para tu tarea.');
      inputRef.current?.focus();
      return;
    }

    const validPriority = Math.max(1, Math.min(Math.floor(priority) || nextAvailable, nextAvailable));
    setSaving(true);
    setError(null);

    try {
      await onSubmit({
        title: cleaned,
        category,
        priority: validPriority,
      });
      onClose();
    } catch {
      setError('No se pudo guardar la tarea. Intenta nuevamente.');
      setSaving(false);
    }
  }

  const quickPriorities = Array.from(
    { length: Math.min(nextAvailable, 6) },
    (_, i) => i + 1
  );
  const willShiftExisting = priority <= pendingCount;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-task-modal-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-zinc-950/40 backdrop-blur-[2px] p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-sheet w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl border border-[#E7E5E0] shadow-xl p-5 sm:p-6 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-6">
        <div className="flex items-start justify-between gap-3 mb-5">
          <div>
            <h2
              id="new-task-modal-title"
              className="text-lg font-semibold tracking-tight text-zinc-900"
            >
              Nueva tarea
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">{dateLabel}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="w-9 h-9 rounded-xl flex items-center justify-center text-zinc-500 hover:bg-[#F1EFEA] hover:text-zinc-900 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleFormSubmit} className="space-y-5">
          {/* Task Title */}
          <div>
            <label
              htmlFor="task-title-input"
              className="block text-sm font-medium text-zinc-800 mb-1.5"
            >
              ¿Qué necesitas hacer?
            </label>
            <input
              ref={inputRef}
              id="task-title-input"
              type="text"
              maxLength={180}
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Ej. Enviar informe semanal antes de las 5 pm"
              className="w-full h-11 px-3.5 rounded-xl border border-[#E7E5E0] bg-[#FAF9F7] text-sm text-zinc-900 placeholder:text-zinc-400 focus:bg-white focus:border-zinc-900 focus:outline-none transition-colors"
            />
          </div>

          {/* One-tap Category Selector */}
          <div>
            <span className="block text-sm font-medium text-zinc-800 mb-2">Categoría</span>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((cat) => {
                const selected = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    aria-pressed={selected}
                    className={`inline-flex items-center gap-2 min-h-10 px-3.5 py-2 rounded-xl border text-xs font-medium transition-all cursor-pointer ${
                      selected
                        ? `${cat.pillActiveBg} ${cat.pillActiveText} ${cat.pillActiveBorder} shadow-xs`
                        : 'bg-[#FAF9F7] text-zinc-700 border-[#E7E5E0] hover:bg-[#F1EFEA]'
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        selected ? 'bg-current opacity-90' : cat.dotColor
                      }`}
                      aria-hidden="true"
                    />
                    <span>{cat.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Initial Priority Picker */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <label
                htmlFor="task-priority-input"
                className="text-sm font-medium text-zinc-800"
              >
                Prioridad inicial
              </label>
              <span className="text-xs text-zinc-500 tabular-nums">
                Sugerida: #{nextAvailable}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {quickPriorities.map((num) => {
                const isSelected = priority === num;
                return (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setPriority(num)}
                    className={`h-10 px-3.5 rounded-xl border text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-zinc-900 text-white border-zinc-900'
                        : 'bg-[#FAF9F7] text-zinc-700 border-[#E7E5E0] hover:bg-[#F1EFEA]'
                    }`}
                  >
                    {num === 1 ? '#1 Enfoque' : `#${num}`}
                  </button>
                );
              })}

              {nextAvailable > 6 && (
                <>
                  <button
                    type="button"
                    onClick={() => setPriority(nextAvailable)}
                    className={`h-10 px-3.5 rounded-xl border text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                      priority === nextAvailable
                        ? 'bg-zinc-900 text-white border-zinc-900'
                        : 'bg-[#FAF9F7] text-zinc-700 border-[#E7E5E0] hover:bg-[#F1EFEA]'
                    }`}
                  >
                    #{nextAvailable} (Final)
                  </button>
                  <input
                    id="task-priority-input"
                    type="number"
                    min={1}
                    max={nextAvailable}
                    value={priority}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (!Number.isNaN(val)) {
                        setPriority(Math.max(1, Math.min(val, nextAvailable)));
                      }
                    }}
                    aria-label="Número de prioridad personalizado"
                    className="w-16 h-10 px-2.5 rounded-xl border border-[#E7E5E0] bg-[#FAF9F7] text-xs font-semibold text-center tabular-nums text-zinc-900 focus:bg-white focus:border-zinc-900 focus:outline-none"
                  />
                </>
              )}
            </div>

            {willShiftExisting && (
              <p className="mt-2 text-xs text-zinc-500">
                Se ubicará en{' '}
                <span className="font-medium text-zinc-800 tabular-nums">#{priority}</span> y
                desplazará automáticamente las tareas siguientes.
              </p>
            )}
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl bg-rose-50 border border-rose-200/80 px-3.5 py-2.5 text-xs text-rose-800"
            >
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="h-11 px-4 rounded-xl text-sm font-medium text-zinc-600 hover:bg-[#F1EFEA] hover:text-zinc-900 transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-11 px-5 rounded-xl bg-zinc-900 text-white text-sm font-medium inline-flex items-center gap-2 hover:bg-zinc-800 active:scale-[0.99] transition-all disabled:opacity-60 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{saving ? 'Guardando…' : 'Agregar tarea'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
