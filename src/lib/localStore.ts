import type { AppUser, Task } from '@/types/task';
import { addDays, getTodayKey } from './dates';

const USERS_KEY = 'agendaj_local_users_v2';
const SESSION_KEY = 'agendaj_local_session_v2';
const TASKS_PREFIX = 'agendaj_local_tasks_v2_';

const USERNAME_REGEX = /^[a-z0-9._-]{3,32}$/;

interface StoredLocalUser {
  id: string;
  username: string;
  displayName: string;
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

export function localSignUp(
  username: string,
  password: string
): { user?: AppUser; error?: string } {
  const displayName = username.trim();
  const normalized = displayName.toLowerCase();

  if (!USERNAME_REGEX.test(normalized)) {
    return {
      error:
        'El usuario debe tener entre 3 y 32 caracteres (solo letras, números, punto, guion o guion bajo).',
    };
  }
  if (password.length < 4) {
    return { error: 'La contraseña debe tener al menos 4 caracteres.' };
  }

  const users = getStoredUsers();
  if (users.some((u) => u.username === normalized)) {
    return { error: 'Ese usuario ya existe. Inicia sesión con tu contraseña.' };
  }

  const created: StoredLocalUser = {
    id: generateId(),
    username: normalized,
    displayName,
    password,
    createdAt: new Date().toISOString(),
  };

  saveStoredUsers([...users, created]);
  const appUser: AppUser = {
    id: created.id,
    username: created.username,
    displayName: created.displayName,
  };
  setLocalSession(appUser);
  seedDemoTasksIfEmpty(appUser.id);
  return { user: appUser };
}

export function localSignIn(
  username: string,
  password: string
): { user?: AppUser; error?: string } {
  const normalized = username.trim().toLowerCase();
  if (!normalized || !password) {
    return { error: 'Ingresa tu usuario y contraseña.' };
  }

  const users = getStoredUsers();
  const match = users.find((u) => u.username === normalized);

  if (!match || match.password !== password) {
    return { error: 'Usuario o contraseña incorrectos.' };
  }

  const appUser: AppUser = {
    id: match.id,
    username: match.username,
    displayName: match.displayName,
  };
  setLocalSession(appUser);
  return { user: appUser };
}

export function localEnterDemo(): AppUser {
  const demoUsername = 'demo';
  const users = getStoredUsers();
  let demoUser = users.find((u) => u.username === demoUsername);

  if (!demoUser) {
    demoUser = {
      id: 'demo-user-agendaj',
      username: demoUsername,
      displayName: 'demo',
      password: 'demo',
      createdAt: new Date().toISOString(),
    };
    saveStoredUsers([...users, demoUser]);
  }

  const appUser: AppUser = {
    id: demoUser.id,
    username: demoUser.username,
    displayName: demoUser.displayName,
  };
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
    {
      id: generateId(),
      user_id: userId,
      task_date: today,
      title: 'Definir propuesta clave y enviar confirmación',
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
