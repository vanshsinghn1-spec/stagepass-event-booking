import { NavLink } from 'react-router-dom';
import { LogOut, Mail, PhoneCall } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const { user, isAdmin, logout } = useAuth();

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `text-[11px] font-semibold uppercase tracking-[0.09em] transition-colors ${
      isActive ? 'text-white underline decoration-[#D1384B] decoration-2 underline-offset-8' : 'text-white/75 hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-30">
      {/* Top black utility strip matching reference */}
      <div className="bg-[#0A0A0A] text-[10px] font-medium uppercase tracking-[0.08em] text-neutral-300">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-1.5 sm:px-6">
          <div className="flex items-center gap-5">
            <span className="inline-flex items-center gap-1.5">
              <Mail className="h-3 w-3 text-[#D1384B]" />
              SUPPORT@STAGEPASS.EVENTS
            </span>
            <span className="hidden items-center gap-1.5 sm:inline-flex">
              <PhoneCall className="h-3 w-3 text-[#D1384B]" />
              INSTANT E-TICKET RESERVATIONS
            </span>
          </div>
          {user && (
            <div className="flex items-center gap-2 text-neutral-300">
              <span>{user.email}</span>
              <span className="rounded bg-[#3B0A1E] px-1.5 py-0.5 text-[9px] font-bold text-white">
                {user.role}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Main burgundy navigation bar */}
      <div className="border-b border-white/10 bg-[#3B0A1E]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <NavLink to="/" className="flex items-center gap-2.5 text-white">
            <svg
              viewBox="0 0 32 32"
              className="h-7 w-7 shrink-0"
              aria-hidden="true"
            >
              <path
                d="M5 7h6.2l4.8 11.8L20.8 7H27L18.4 26h-4.8L5 7z"
                fill="#FFFFFF"
              />
              <circle cx="25" cy="9" r="3" fill="#D1384B" />
            </svg>
            <div className="leading-none">
              <span className="block text-base font-extrabold tracking-tight text-white">
                stagepass
              </span>
              <span className="block text-[9px] font-medium tracking-wide text-rose-200/80">
                ticketing.io
              </span>
            </div>
          </NavLink>

          <nav className="flex items-center gap-6" aria-label="Primary">
            <NavLink to="/" end className={linkClass}>
              Events
            </NavLink>
            <NavLink to="/bookings" className={linkClass}>
              My Bookings
            </NavLink>
            {isAdmin && (
              <NavLink to="/admin" className={linkClass}>
                Admin Studio
              </NavLink>
            )}
          </nav>

          {user && (
            <div className="flex items-center gap-3">
              <span className="hidden text-xs font-medium text-rose-100/90 md:inline">
                {user.name}
              </span>
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-1.5 rounded bg-[#D1384B] px-3.5 py-2 text-[11px] font-bold uppercase tracking-wider text-white transition hover:bg-[#BC2F41]"
              >
                <LogOut className="h-3.5 w-3.5" />
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
