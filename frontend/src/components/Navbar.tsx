import { NavLink } from 'react-router-dom';
import { Calendar, LogOut, ShieldCheck, Ticket } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const { user, isAdmin, logout } = useAuth();

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-indigo-500/20 text-indigo-300 ring-1 ring-indigo-500/40'
        : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-6">
          <NavLink to="/" className="flex items-center gap-2.5 text-white">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 shadow-lg shadow-indigo-500/25">
              <Ticket className="h-5 w-5 text-white" />
            </span>
            <div>
              <span className="text-lg font-bold tracking-tight">StagePass</span>
              <span className="ml-2 hidden rounded-full bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-400 sm:inline">
                Event Booking
              </span>
            </div>
          </NavLink>

          <nav className="flex items-center gap-1.5" aria-label="Primary">
            <NavLink to="/" end className={linkClass}>
              <Calendar className="h-4 w-4" />
              Events
            </NavLink>
            <NavLink to="/bookings" className={linkClass}>
              <Ticket className="h-4 w-4" />
              My Bookings
            </NavLink>
            {isAdmin && (
              <NavLink to="/admin" className={linkClass}>
                <ShieldCheck className="h-4 w-4" />
                Admin Studio
              </NavLink>
            )}
          </nav>
        </div>

        {user && (
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-medium text-slate-100">{user.name}</p>
              <p className="text-xs text-slate-400">{user.email}</p>
            </div>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                isAdmin
                  ? 'bg-violet-500/20 text-violet-300 ring-1 ring-violet-500/40'
                  : 'bg-slate-800 text-slate-300'
              }`}
            >
              {user.role}
            </span>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm font-medium text-slate-300 transition hover:border-slate-600 hover:bg-slate-800 hover:text-white"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
