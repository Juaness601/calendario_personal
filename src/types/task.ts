export type TaskCategory =
  | 'cosas_importantes'
  | 'negocios_futuro'
  | 'estudio'
  | 'oficio_casa'
  | 'juegos';

export type CategoryFilter = 'todas' | TaskCategory;

export type TaskStatus = 'pending' | 'completed' | 'incomplete' | 'moved';

export interface Task {
  id: string;
  user_id: string;
  task_date: string; // YYYY-MM-DD
  title: string;
  category: TaskCategory;
  priority: number; // 1..N
  status: TaskStatus;
  created_at: string;
}

export interface AppUser {
  id: string;
  username: string;
  displayName: string;
}

export interface CategoryMeta {
  id: TaskCategory;
  label: string;
  shortLabel: string;
  barColor: string;
  dotColor: string;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  pillActiveBg: string;
  pillActiveText: string;
  pillActiveBorder: string;
  ringColor: string;
}

export const CATEGORIES: CategoryMeta[] = [
  {
    id: 'cosas_importantes',
    label: 'Cosas importantes',
    shortLabel: 'Importantes',
    barColor: 'bg-rose-500',
    dotColor: 'bg-rose-500',
    badgeBg: 'bg-rose-50',
    badgeText: 'text-rose-800',
    badgeBorder: 'border-rose-200/80',
    pillActiveBg: 'bg-rose-600',
    pillActiveText: 'text-white',
    pillActiveBorder: 'border-rose-600',
    ringColor: 'ring-rose-500/25',
  },
  {
    id: 'negocios_futuro',
    label: 'Importante negocios a futuro',
    shortLabel: 'Negocios a futuro',
    barColor: 'bg-violet-500',
    dotColor: 'bg-violet-500',
    badgeBg: 'bg-violet-50',
    badgeText: 'text-violet-800',
    badgeBorder: 'border-violet-200/80',
    pillActiveBg: 'bg-violet-600',
    pillActiveText: 'text-white',
    pillActiveBorder: 'border-violet-600',
    ringColor: 'ring-violet-500/25',
  },
  {
    id: 'estudio',
    label: 'Estudio',
    shortLabel: 'Estudio',
    barColor: 'bg-blue-500',
    dotColor: 'bg-blue-500',
    badgeBg: 'bg-blue-50',
    badgeText: 'text-blue-800',
    badgeBorder: 'border-blue-200/80',
    pillActiveBg: 'bg-blue-600',
    pillActiveText: 'text-white',
    pillActiveBorder: 'border-blue-600',
    ringColor: 'ring-blue-500/25',
  },
  {
    id: 'oficio_casa',
    label: 'Oficio casa',
    shortLabel: 'Oficio casa',
    barColor: 'bg-amber-500',
    dotColor: 'bg-amber-500',
    badgeBg: 'bg-amber-50',
    badgeText: 'text-amber-900',
    badgeBorder: 'border-amber-200/90',
    pillActiveBg: 'bg-amber-500',
    pillActiveText: 'text-zinc-950',
    pillActiveBorder: 'border-amber-500',
    ringColor: 'ring-amber-500/30',
  },
  {
    id: 'juegos',
    label: 'Juegos',
    shortLabel: 'Juegos',
    barColor: 'bg-emerald-500',
    dotColor: 'bg-emerald-500',
    badgeBg: 'bg-emerald-50',
    badgeText: 'text-emerald-800',
    badgeBorder: 'border-emerald-200/80',
    pillActiveBg: 'bg-emerald-600',
    pillActiveText: 'text-white',
    pillActiveBorder: 'border-emerald-600',
    ringColor: 'ring-emerald-500/25',
  },
];

export const CATEGORY_MAP: Record<TaskCategory, CategoryMeta> = Object.fromEntries(
  CATEGORIES.map((category) => [category.id, category])
) as Record<TaskCategory, CategoryMeta>;
