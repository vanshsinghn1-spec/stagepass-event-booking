import React, { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function AuthPage() {
  const { isAuthenticated, login, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register(name, email, password);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const fillDemoAdmin = () => {
    setMode('login');
    setEmail('admin@eventhub.local');
    setPassword('AdminPassword123!');
    setError(null);
  };

  const inputClass =
    'w-full rounded-md border border-[#D4CED0] bg-white px-3.5 py-2.5 text-sm text-[#141414] placeholder-[#A1A1AA] focus:border-[#3B0A1E] focus:outline-none';

  return (
    <div className="flex min-h-screen flex-col bg-white">
      {/* Black utility bar */}
      <div className="bg-[#0A0A0A] px-6 py-1.5 text-[10px] font-medium uppercase tracking-[0.08em] text-neutral-300">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <span>SUPPORT@STAGEPASS.EVENTS</span>
          <span>SECURE EVENT TICKETING</span>
        </div>
      </div>

      {/* Main split architectural layout */}
      <div className="grid flex-1 lg:grid-cols-12">
        {/* Left Burgundy Editorial Panel */}
        <section className="flex flex-col justify-between bg-[#3B0A1E] px-8 py-12 text-white lg:col-span-6 lg:px-16 lg:py-16">
          <div className="flex items-center gap-2.5">
            <svg viewBox="0 0 32 32" className="h-8 w-8" aria-hidden="true">
              <path d="M5 7h6.2l4.8 11.8L20.8 7H27L18.4 26h-4.8L5 7z" fill="#FFFFFF" />
              <circle cx="25" cy="9" r="3" fill="#D1384B" />
            </svg>
            <div className="leading-none">
              <span className="block text-lg font-extrabold tracking-tight">stagepass</span>
              <span className="block text-[10px] text-rose-200/80">ticketing.io</span>
            </div>
          </div>

          <div className="my-12 max-w-md">
            <p className="text-xs font-semibold uppercase tracking-widest text-rose-200/80">
              StagePass.Events
            </p>
            <h1 className="mt-3 text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
              Secure Tickets For Every Event!
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-rose-100/80">
              StagePass helps you discover concerts, conferences, sports fixtures, and theatre performances—with real-time seat inventory and instant digital booking records.
            </p>
          </div>

          {/* Minimalist geometric ticket preview card matching reference */}
          <div className="hidden max-w-sm lg:block" aria-hidden="true">
            <div className="relative rounded-xl bg-white p-5 text-[#141414] shadow-xl">
              <div className="-mx-5 -mt-5 mb-4 h-4 rounded-t-xl bg-[#0A0A0A]" />
              <div className="space-y-2">
                <div className="h-2 w-3/4 rounded bg-[#E7E4E2]" />
                <div className="h-2 w-1/2 rounded bg-[#E7E4E2]" />
              </div>
              <div className="mt-4 h-14 rounded-lg bg-[#E4F3ED]" />
              <div className="absolute -bottom-4 -left-4 w-28 rounded-lg bg-[#5AB472] p-3 shadow-md">
                <div className="space-y-1.5">
                  <div className="h-1.5 w-full rounded bg-white/70" />
                  <div className="h-1.5 w-4/5 rounded bg-white/70" />
                  <div className="h-1.5 w-3/5 rounded bg-white/70" />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Right Crisp White Form Panel */}
        <section className="flex items-center justify-center bg-[#F7F5F3] px-6 py-12 lg:col-span-6 lg:px-14">
          <div className="w-full max-w-md rounded-xl border border-[#E6DADC] bg-white p-7 shadow-sm">
            <div className="mb-6 grid grid-cols-2 rounded-md border border-[#E6DADC] bg-[#F7F5F3] p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`rounded py-2 text-xs font-bold uppercase tracking-wider transition ${
                  mode === 'login'
                    ? 'bg-[#D1384B] text-white'
                    : 'text-[#52525B] hover:text-[#141414]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError(null);
                }}
                className={`rounded py-2 text-xs font-bold uppercase tracking-wider transition ${
                  mode === 'register'
                    ? 'bg-[#D1384B] text-white'
                    : 'text-[#52525B] hover:text-[#141414]'
                }`}
              >
                Create Account
              </button>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-4 rounded-md border border-[#D1384B]/40 bg-[#FCEBEE] px-4 py-2.5 text-sm font-medium text-[#9F1F30]"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <div>
                  <label htmlFor="auth-name" className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#52525B]">
                    Full Name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    minLength={2}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Mercer"
                    className={inputClass}
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#52525B]">
                  Email Address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="auth-password" className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#52525B]">
                  Password
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className={inputClass}
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full rounded-md bg-[#D1384B] py-2.5 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-[#BC2F41] disabled:opacity-60"
              >
                {isSubmitting
                  ? 'Please wait...'
                  : mode === 'login'
                  ? 'Sign In'
                  : 'Register & Continue'}
              </button>
            </form>

            <div className="mt-6 rounded-lg border border-[#E6DADC] bg-[#F7F5F3] p-3.5 text-xs text-[#52525B]">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-bold text-[#141414]">
                  <ShieldCheck className="h-4 w-4 text-[#0D6E52]" />
                  Seeded Admin Demo
                </span>
                <button
                  type="button"
                  onClick={fillDemoAdmin}
                  className="font-bold text-[#D1384B] hover:underline"
                >
                  Use Admin Credentials
                </button>
              </div>
              <p className="mt-1 font-mono text-[11px] text-[#71717A]">
                admin@eventhub.local / AdminPassword123!
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
