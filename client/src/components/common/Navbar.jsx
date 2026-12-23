import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { imgUrl } from '../../utils/format.js';
import NotificationBell from './NotificationBell.jsx';
import SearchBox from './SearchBox.jsx';
import {
  Ticket,
  Film,
  QrCode,
  ShieldCheck,
  LogOut,
  Menu,
  X,
} from 'lucide-react';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinkClass = ({ isActive }) =>
    `relative inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all duration-200 whitespace-nowrap ${
      isActive
        ? 'bg-white/[0.11] text-white border border-white/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_0_18px_-6px_rgba(56,189,248,0.5)]'
        : 'text-slate-400 hover:text-white hover:bg-white/[0.05] border border-transparent'
    }`;

  return (
    <header className="sticky top-0 z-50 bg-[#070B14]/82 backdrop-blur-2xl border-b border-white/[0.08] shadow-[0_8px_30px_rgba(0,0,0,0.45)]">
      {/* Precision cyber hairline highlight at top & bottom edge */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-sky-400/40 to-transparent" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-[68px] flex items-center justify-between gap-3 lg:gap-5">
        {/* Brand Logo */}
        <Link to="/" className="flex items-center group shrink-0">
          <img
            src="/logo.png"
            alt="TicketHub"
            className="h-9 sm:h-10 w-auto object-contain transition-transform group-hover:scale-[1.03]"
          />
        </Link>

        {/* High-Tech Command Search Box */}
        <SearchBox
          className="flex-1 max-w-sm xl:max-w-md hidden md:block"
          inputClass="w-full rounded-xl bg-white/[0.04] hover:bg-white/[0.06] border border-white/[0.1] pl-10 pr-10 py-2 text-xs sm:text-sm text-slate-100 placeholder:text-slate-400 transition-all focus:outline-none focus:bg-[#0D1426] focus:border-sky-400/60 focus:ring-2 focus:ring-sky-400/20 focus:shadow-[0_0_24px_-6px_rgba(56,189,248,0.4)]"
          placeholder="Tìm phim, đạo diễn, diễn viên..."
        />

        {/* Desktop Navigation Rail */}
        <nav className="hidden lg:flex items-center gap-1 p-1 rounded-xl bg-white/[0.03] border border-white/[0.08] shadow-inner">
          <NavLink to="/" end className={navLinkClass}>
            {({ isActive }) => (
              <>
                <Film className={`h-4 w-4 ${isActive ? 'text-accent' : 'text-slate-400'}`} />
                <span>Phim & Sự kiện</span>
              </>
            )}
          </NavLink>

          {user && (
            <NavLink to="/my-tickets" className={navLinkClass}>
              {({ isActive }) => (
                <>
                  <Ticket className={`h-4 w-4 ${isActive ? 'text-sky-400' : 'text-slate-400'}`} />
                  <span>Vé của tôi</span>
                </>
              )}
            </NavLink>
          )}

          {user && ['STAFF', 'ADMIN'].includes(user.role) && (
            <NavLink to="/staff/check-in" className={navLinkClass}>
              {({ isActive }) => (
                <>
                  <QrCode className={`h-4 w-4 ${isActive ? 'text-emerald-400' : 'text-slate-400'}`} />
                  <span>Soát vé</span>
                </>
              )}
            </NavLink>
          )}

          {user?.role === 'ADMIN' && (
            <NavLink to="/admin" className={navLinkClass}>
              {({ isActive }) => (
                <>
                  <ShieldCheck className={`h-4 w-4 ${isActive ? 'text-amber-300' : 'text-amber-400/80'}`} />
                  <span className={isActive ? 'text-amber-200' : 'text-amber-300/90'}>Quản trị</span>
                </>
              )}
            </NavLink>
          )}
        </nav>

        {/* Actions / User Command Dock */}
        <div className="flex items-center gap-2 shrink-0">
          {user ? (
            <div className="flex items-center gap-2">
              <NotificationBell />

              <Link
                to="/profile"
                className="hidden sm:flex items-center gap-2.5 pl-1.5 pr-3 py-1 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.1] hover:border-sky-400/40 transition-all text-xs sm:text-sm font-medium text-slate-200 group"
              >
                <div className="h-7 w-7 rounded-lg bg-surface2 border border-white/15 flex items-center justify-center text-white text-xs font-bold overflow-hidden shrink-0">
                  {user.avatarUrl ? (
                    <img
                      src={imgUrl(user.avatarUrl)}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                      onError={(e) => { e.currentTarget.style.display = 'none'; }}
                    />
                  ) : (
                    user.fullName?.charAt(0) || 'U'
                  )}
                </div>
                <div className="flex flex-col leading-tight min-w-0">
                  <span className="max-w-[115px] truncate text-xs font-semibold text-white group-hover:text-sky-300 transition-colors">
                    {user.fullName}
                  </span>
                  {user.role !== 'USER' && (
                    <span className="font-mono text-[9px] font-bold tracking-wider text-amber-400 uppercase">
                      {user.role}
                    </span>
                  )}
                </div>
              </Link>

              <button
                type="button"
                className="h-9 w-9 rounded-xl flex items-center justify-center bg-white/[0.04] hover:bg-rose-500/20 text-slate-300 hover:text-rose-400 border border-white/[0.1] hover:border-rose-500/40 transition-all active:scale-95"
                onClick={() => {
                  logout();
                  navigate('/');
                }}
                title="Đăng xuất"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link to="/login" className="btn-ghost !py-2 !px-3.5 text-xs sm:text-sm !rounded-xl">
                Đăng nhập
              </Link>
              <Link to="/register" className="btn-primary !py-2 !px-4 text-xs sm:text-sm !rounded-xl">
                <span>Đăng ký</span>
              </Link>
            </div>
          )}

          {/* Mobile menu trigger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden h-9 w-9 rounded-xl flex items-center justify-center bg-white/[0.05] border border-white/10 text-slate-300 hover:text-white"
            aria-label="Mở menu"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-white/10 bg-[#0A0F1E]/95 backdrop-blur-2xl px-4 py-4 space-y-3">
          <SearchBox
            className="md:hidden"
            inputClass="input !pl-10 !pr-11 !py-2 text-sm"
            placeholder="Tìm phim, sự kiện..."
            onDone={() => setMobileMenuOpen(false)}
          />
          <div className="flex flex-col gap-1.5 pt-1">
            <Link
              to="/"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-200 hover:bg-white/[0.08]"
            >
              <Film className="h-4 w-4 text-accent" />
              <span>Phim & Sự kiện</span>
            </Link>
            {user && (
              <Link
                to="/my-tickets"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-200 hover:bg-white/[0.08]"
              >
                <Ticket className="h-4 w-4 text-sky-400" />
                <span>Vé của tôi</span>
              </Link>
            )}
            {user && ['STAFF', 'ADMIN'].includes(user.role) && (
              <Link
                to="/staff/check-in"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-200 hover:bg-white/[0.08]"
              >
                <QrCode className="h-4 w-4 text-emerald-400" />
                <span>Soát vé</span>
              </Link>
            )}
            {user?.role === 'ADMIN' && (
              <Link
                to="/admin"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-amber-300 hover:bg-white/[0.08]"
              >
                <ShieldCheck className="h-4 w-4 text-amber-400" />
                <span>Khu vực Quản trị</span>
              </Link>
            )}
            {user && (
              <Link
                to="/profile"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-200 hover:bg-white/[0.08]"
              >
                <div className="h-7 w-7 rounded-lg overflow-hidden bg-white/10 flex items-center justify-center text-xs font-bold shrink-0 border border-white/15">
                  {user.avatarUrl ? (
                    <img
                      src={imgUrl(user.avatarUrl)}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                      onError={(e) => { e.currentTarget.style.display = 'none'; }}
                    />
                  ) : (
                    user.fullName?.charAt(0) || 'U'
                  )}
                </div>
                <span className="truncate">{user.fullName} (Hồ sơ)</span>
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
