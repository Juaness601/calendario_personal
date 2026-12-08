'use client';

import { useState } from 'react';
import { ArrowRight, Cloud, Eye, EyeOff, HardDrive, Loader2 } from 'lucide-react';
import type { AppUser } from '@/types/task';
import { isSupabaseConfigured } from '@/lib/supabase';
import {
  enterLocalDemoAccount,
  signInWithUsername,
  signUpWithUsername,
} from '@/lib/taskService';
import { AgendaJLogo } from './AgendaJLogo';

interface AuthViewProps {
  onAuthenticated: (user: AppUser) => void;
}

export function AuthView({ onAuthenticated }: AuthViewProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setSubmitting(true);

    try {
      const result =
        mode === 'login'
          ? await signInWithUsername(username, password)
          : await signUpWithUsername(username, password);

      if (result.error) {
        setErrorMessage(result.error);
        return;
      }

      if (result.user) {
        onAuthenticated(result.user);
      }
    } catch {
      setErrorMessage('Ocurrió un error al conectar. Intenta nuevamente.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDemoAccess() {
    setErrorMessage(null);
    setSubmitting(true);
    try {
      const demoUser = await enterLocalDemoAccount();
      onAuthenticated(demoUser);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-dvh flex flex-col items-center justify-center px-5 py-10">
      <div className="w-full max-w-[400px]">
        <div className="flex flex-col items-center text-center mb-8">
          <AgendaJLogo size={68} className="mb-4 rounded-2xl shadow-md" />
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">AgendaJ</h1>
          <p className="mt-1.5 text-sm text-zinc-600 max-w-[28ch] leading-relaxed">
            Una sola prioridad a la vez. Tu día ordenado del #1 al #N, sin ruido.
          </p>
        </div>

        <section className="surface-card rounded-3xl p-6 sm:p-7">
          <div
            role="tablist"
            aria-label="Tipo de acceso"
            className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-[#F1EFEA] mb-6"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => {
                setMode('login');
                setErrorMessage(null);
              }}
              className={`h-10 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                mode === 'login'
                  ? 'bg-white text-zinc-900 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              Iniciar sesión
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              onClick={() => {
                setMode('register');
                setErrorMessage(null);
              }}
              className={`h-10 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                mode === 'register'
                  ? 'bg-white text-zinc-900 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              Crear usuario
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label
                htmlFor="auth-username"
                className="block text-sm font-medium text-zinc-800 mb-1.5"
              >
                Usuario
              </label>
              <input
                id="auth-username"
                type="text"
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="ej. juan"
                className="w-full h-11 px-3.5 rounded-xl border border-[#E7E5E0] bg-[#FAF9F7] text-sm text-zinc-900 placeholder:text-zinc-400 transition-colors focus:bg-white focus:border-zinc-900 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="block text-sm font-medium text-zinc-800 mb-1.5"
              >
                Contraseña
              </label>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  required
                  minLength={4}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mínimo 4 caracteres"
                  className="w-full h-11 pl-3.5 pr-11 rounded-xl border border-[#E7E5E0] bg-[#FAF9F7] text-sm text-zinc-900 placeholder:text-zinc-400 transition-colors focus:bg-white focus:border-zinc-900 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center rounded-lg text-zinc-500 hover:text-zinc-800 hover:bg-zinc-100 transition-colors cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="rounded-xl bg-rose-50 border border-rose-200/80 px-3.5 py-2.5 text-sm text-rose-800"
              >
                {errorMessage}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-11 rounded-xl bg-zinc-900 text-white text-sm font-medium flex items-center justify-center gap-2 hover:bg-zinc-800 active:scale-[0.99] transition-all disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Procesando…</span>
                </>
              ) : (
                <>
                  <span>{mode === 'login' ? 'Entrar a mi calendario' : 'Crear usuario'}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {!isSupabaseConfigured && (
            <div className="mt-5 pt-5 border-t border-[#E7E5E0]">
              <button
                type="button"
                onClick={handleDemoAccess}
                disabled={submitting}
                className="w-full h-11 rounded-xl border border-[#D4D1C9] bg-white text-zinc-800 text-sm font-medium hover:bg-[#F8F7F4] active:scale-[0.99] transition-all cursor-pointer"
              >
                Probar ahora con datos de ejemplo
              </button>
            </div>
          )}
        </section>

        <div className="mt-5 flex items-center justify-center gap-2 text-xs text-zinc-500">
          {isSupabaseConfigured ? (
            <>
              <Cloud className="w-3.5 h-3.5 text-emerald-600" />
              <span>Sincronización en la nube conectada con Supabase</span>
            </>
          ) : (
            <>
              <HardDrive className="w-3.5 h-3.5 text-amber-600" />
              <span>Modo local activo · Configura Supabase para sincronizar PC y celular</span>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
