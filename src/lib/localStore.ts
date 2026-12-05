import type { AppUser, Task } from '@/types/task';
import { addDays, getTodayKey } from './dates';

const USERS_KEY = 'focusday_local_users_v1';
const SESSION_KEY = 'focusday_local_session_v1';
const TASKS_PREFIX = 'focusday_local_tasks_v1_';

interface StoredLocalUser {
  id: string;
  email: string;
  password: string;
  createdAt: string;
}

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `local-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function getStoredUsers(): StoredLocalUser[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(USERS_KEY);
    return raw ? (JSON.parse(raw) as StoredLocalUser[]) : [];
  } catch {
    return [];
  }
}

function saveStoredUsers(users: StoredLocalUser[]): void {
  if (!isBrowser()) return;
  window.localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

export function getLocalSession(): AppUser | null {
  if (!isBrowser()) return null;
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as AppUser) : null;
  } catch {
    return null;
  }
}

function setLocalSession(user: AppUser | null): void {
  if (!isBrowser()) return;
  if (!user) {
    window.localStorage.removeItem(SESSION_KEY);
  } else {
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(user));
  }
}

export function localSignUp(email: string, password: string): { user?: AppUser; error?: string } {
  const normalized = email.trim().toLowerCase();
  if (!normalized || !normalized.includes('@')) {
    return { error: 'Ingresa un correo electrónico válido.' };
  }
  if (password.length < 6) {
    return { error: 'La contraseña debe tener al menos 6 caracteres.' };
  }

  const users = getStoredUsers();
  if (users.some((u) => u.email === normalized)) {
    return { error: 'Ya existe una cuenta con ese correo. Inicia sesión.' };
  }

  const created: StoredLocalUser = {
    id: generateId(),
    email: normalized,
    password,
    createdAt: new Date().toISOString(),
  };

  saveStoredUsers([...users, created]);
  const appUser: AppUser = { id: created.id, email: created.email };
  setLocalSession(appUser);
  seedDemoTasksIfEmpty(appUser.id);
  return { user: appUser };
}

export function localSignIn(email: string, password: string): { user?: AppUser; error?: string } {
  const normalized = email.trim().toLowerCase();
  if (!normalized || !password) {
    return { error: 'Completa tu correo y contraseña.' };
  }

  const users = getStoredUsers();
  const match = users.find((u) => u.email === normalized);

  if (!match) {
    return { error: 'No encontramos una cuenta con ese correo. Crea una cuenta nueva o usa la cuenta de prueba.' };
  }

  if (match.password !== password) {
    return { error: 'Contraseña incorrecta. Verifica e intenta de nuevo.' };
  }

  const appUser: AppUser = { id: match.id, email: match.email };
  setLocalSession(appUser);
  return { user: appUser };
}

export function localEnterDemo(): AppUser {
  const demoEmail = 'demo@focusday.app';
  const users = getStoredUsers();
  let demoUser = users.find((u) => u.email === demoEmail);

  if (!demoUser) {
    demoUser = {
      id: 'demo-user-focusday',
      email: demoEmail,
      password: 'demo-password',
      createdAt: new Date().toISOString(),
    };
    saveStoredUsers([...users, demoUser]);
  }

  const appUser: AppUser = { id: demoUser.id, email: demoUser.email, name: 'Cuenta de prueba' };
  setLocalSession(appUser);
  seedDemoTasksIfEmpty(appUser.id);
  return appUser;
}

export function localSignOut(): void {
  setLocalSession(null);
}

export function loadLocalTasks(userId: string): Task[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(`${TASKS_PREFIX}${userId}`);
    return raw ? (JSON.parse(raw) as Task[]) : [];
  } catch {
    return [];
  }
}

export function saveLocalTasks(userId: string, tasks: Task[]): void {
  if (!isBrowser()) return;
  window.localStorage.setItem(`${TASKS_PREFIX}${userId}`, JSON.stringify(tasks));
}

function seedDemoTasksIfEmpty(userId: string): void {
  if (!isBrowser()) return;
  const key = `${TASKS_PREFIX}${userId}`;
  if (window.localStorage.getItem(key) !== null) return;

  const today = getTodayKey();
  const yesterday = addDays(today, -1);
  const tomorrow = addDays(today, 1);
  const twoDaysAgo = addDays(today, -2);
  const now = new Date().toISOString();

  const initialTasks: Task[] = [
    // Ayer: todas completadas (punto verde esmeralda en calendario)
    {
      id: generateId(),
      user_id: userId,
      task_date: yesterday,
      title: 'Revisar presupuesto mensual y facturas',
      category: 'cosas_importantes',
      priority: 1,
      status: 'completed',
      created_at: now,
    },
    {
      id: generateId(),
      user_id: userId,
      task_date: yesterday,
      title: 'Ordenar escritorio y limpiar cocina',
      category: 'oficio_casa',
      priority: 2,
      status: 'completed',
      created_at: now,
    },
    // Hace 2 días: completadas
    {
      id: generateId(),
      user_id: userId,
      task_date: twoDaysAgo,
      title: 'Completar módulo de fundamentos de SQL',
      category: 'estudio',
      priority: 1,
      status: 'completed',
      created_at: now,
    },
    // Hoy: 4 pendientes + 1 completada (punto ámbar en calendario, muestra #1 en Enfoque Principal)
    {
      id: generateId(),
      user_id: userId,
      task_date: today,
      title: 'Definir propuesta clave y enviar correo de confirmación',
      category: 'cosas_importantes',
      priority: 1,
      status: 'pending',
      created_at: now,
    },
    {
      id: generateId(),
      user_id: userId,
      task_date: today,
      title: 'Investigar modelo de ingresos para proyecto paralelo',
      category: 'negocios_futuro',
      priority: 2,
      status: 'pending',
      created_at: now,
    },
    {
      id: generateId(),
      user_id: userId,
      task_date: today,
      title: 'Repasar apuntes y resolver 3 ejercicios prácticos',
      category: 'estudio',
      priority: 3,
      status: 'pending',
      created_at: now,
    },
    {
      id: generateId(),
      user_id: userId,
      task_date: today,
      title: 'Hacer mercado semanal y doblar ropa',
      category: 'oficio_casa',
      priority: 4,
      status: 'pending',
      created_at: now,
    },
    {
      id: generateId(),
      user_id: userId,
      task_date: today,
      title: '45 min de partida cooperativa al cerrar el día',
      category: 'juegos',
      priority: 5,
      status: 'completed',
      created_at: now,
    },
    // Mañana: 1 tarea planificada (punto ámbar)
    {
      id: generateId(),
      user_id: userId,
      task_date: tomorrow,
      title: 'Planear metas semanales y revisar prioridades',
      category: 'negocios_futuro',
      priority: 1,
      status: 'pending',
      created_at: now,
    },
  ];

  saveLocalTasks(userId, initialTasks);
}

export function createLocalTaskId(): string {
  return generateId();
}
