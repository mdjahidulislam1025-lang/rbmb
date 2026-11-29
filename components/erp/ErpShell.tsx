import * as React from 'react';
import * as RouterDom from 'react-router-dom';
import {
  Search,
  Bell,
  Maximize2,
  Minimize2,
  Moon,
  Sun,
  LogOut,
  Menu,
  X,
  ChevronRight,
  ChevronDown,
  Globe,
  ExternalLink,
  AlertTriangle,
  Calendar,
  Clock,
} from 'lucide-react';
import { useApp } from '../../App';
import { heroCampusImg } from '../../src/assets/media';
import { formatDhakaClock, getDhakaTodayISO } from '../../utils/dhakaTime';

const { useState, useEffect, useMemo } = React;
const { Link, useNavigate } = RouterDom;

export interface ErpNavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  badge?: number | string;
  section?: string;
}

interface ErpShellProps {
  roleLabel: string;
  portalTitle: string;
  navItems: ErpNavItem[];
  activeTab: string;
  onSelectTab: (id: string) => void;
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
  searchPlaceholder?: string;
  heroTitle?: string;
  heroSubtitle?: string;
  showHeroBanner?: boolean;
  headerActions?: React.ReactNode;
  children: React.ReactNode;
}

export const ErpShell: React.FC<ErpShellProps> = ({
  roleLabel,
  portalTitle,
  navItems,
  activeTab,
  onSelectTab,
  searchQuery,
  onSearchChange,
  searchPlaceholder,
  heroTitle,
  heroSubtitle,
  showHeroBanner = false,
  headerActions,
  children,
}) => {
  const {
    lang,
    setLang,
    theme,
    toggleTheme,
    user,
    logout,
    logoutGoogle,
    setSearchOpen,
    portalNotifications,
    settings,
    t,
  } = useApp();
  const navigate = useNavigate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [clockText, setClockText] = useState(() => formatDhakaClock(lang));

  useEffect(() => {
    setClockText(formatDhakaClock(lang));
    const id = setInterval(() => setClockText(formatDhakaClock(lang)), 30000);
    return () => clearInterval(id);
  }, [lang]);

  const roleNotifications = useMemo(() => {
    const role = user?.role;
    return portalNotifications
      .filter(
        (n) =>
          n.targetRole === 'all' ||
          n.targetRole === role ||
          role === 'admin' ||
          role === 'headmaster'
      )
      .slice(0, 8);
  }, [portalNotifications, user?.role]);

  const activeNav = navItems.find((n) => n.id === activeTab);

  const groupedNav = useMemo(() => {
    const sections: Array<{ section?: string; items: ErpNavItem[] }> = [];
    navItems.forEach((item) => {
      const existing = sections.find((s) => s.section === item.section);
      if (existing) existing.items.push(item);
      else sections.push({ section: item.section, items: [item] });
    });
    return sections;
  }, [navItems]);

  const handleToggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen?.().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  const handleSignOut = async () => {
    setProfileOpen(false);
    await logoutGoogle().catch(() => {});
    logout();
    navigate('/login/student');
  };

  const bannerImage = settings.schoolPhoto || heroCampusImg;

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#0A1E45] text-white select-none">
      <div className="px-5 py-5 border-b border-white/10 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-amber-500 text-[#0A1E45] font-black text-base flex items-center justify-center shrink-0">
            R
          </div>
          <div className="min-w-0">
            <p className="text-sm font-black leading-tight tracking-tight truncate">RBMB Smart School</p>
            <p className="text-[11px] text-blue-200/80 font-medium truncate">Learn · Grow · Excel</p>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1.5 rounded-lg hover:bg-white/10 text-blue-100"
          aria-label="Close navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="px-4 py-3 border-b border-white/10">
        <p className="text-[10px] font-bold uppercase tracking-widest text-blue-300/80">{roleLabel}</p>
        <p className="text-xs font-bold text-white truncate mt-0.5">{portalTitle}</p>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {groupedNav.map((grp, gIdx) => (
          <div key={grp.section || `g_${gIdx}`} className="space-y-1">
            {grp.section && (
              <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-widest text-blue-200/60">
                {grp.section}
              </p>
            )}
            {grp.items.map((item) => {
              const isActive = item.id === activeTab;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-[13px] font-semibold transition-colors text-left ${
                    isActive
                      ? 'bg-[#0066FF] text-white'
                      : 'text-blue-100/85 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span className="shrink-0 opacity-90">{item.icon}</span>
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge !== undefined && Number(item.badge) > 0 && (
                    <span
                      className={`text-[10px] font-black px-1.5 py-0.5 rounded-md tabular-nums ${
                        isActive ? 'bg-white/20 text-white' : 'bg-rose-500 text-white'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="p-4 border-t border-white/10 space-y-3">
        <div className="rounded-xl bg-gradient-to-br from-[#0F2F68] to-[#0A204B] border border-white/10 p-3.5">
          <p className="text-xs font-bold text-amber-300">{t(settings.name)}</p>
          <p className="text-[11px] text-blue-100/80 mt-0.5">
            {lang === 'bn' ? 'EIIN: ১০৫৮৪২ · স্থাপিত ১৯৫৮' : `EIIN: ${settings.eiin || '105842'} · Est. 1958`}
          </p>
          <Link
            to="/"
            className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-white/90 hover:text-white"
          >
            <span>{lang === 'bn' ? 'মূল ওয়েবসাইট দেখুন' : 'View Public Website'}</span>
            <ExternalLink className="w-3 h-3" />
          </Link>
        </div>
        <p className="text-[10px] text-center text-blue-200/60 font-medium">
          © 2026 RBMB Smart School
        </p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F5F7FB] dark:bg-slate-950 flex">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-[180] lg:hidden flex">
          <div className="fixed inset-0 bg-slate-950/60" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative w-72 max-w-[85vw] h-full z-10">{sidebarContent}</aside>
        </div>
      )}

      {/* Main Content Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Enterprise Header Bar */}
        <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>

            {onSearchChange ? (
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery || ''}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder={searchPlaceholder || (lang === 'bn' ? 'তথ্য খুঁজুন...' : 'Search records...')}
                  className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-transparent focus:border-[#0066FF] text-xs font-medium text-slate-900 dark:text-white outline-none"
                />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-300 text-xs font-medium hover:bg-slate-200/70 dark:hover:bg-slate-700 max-w-sm w-full justify-between"
              >
                <span className="flex items-center gap-2 truncate">
                  <Search className="w-4 h-4 shrink-0" />
                  <span className="truncate">
                    {lang === 'bn' ? 'যেকোনো তথ্য খুঁজুন...' : 'Search students, notices, modules...'}
                  </span>
                </span>
                <span className="hidden sm:inline text-[10px] font-bold text-slate-400">Ctrl + K</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {headerActions}

            <button
              type="button"
              onClick={() => setLang(lang === 'bn' ? 'en' : 'bn')}
              className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1"
              title="Toggle language"
            >
              <Globe className="w-3.5 h-3.5 text-[#0066FF]" />
              <span>{lang === 'bn' ? 'EN' : 'বাংলা'}</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={handleToggleFullscreen}
              className="hidden sm:inline-flex p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Toggle fullscreen"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>

            {/* Notification Popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((p) => !p);
                  setProfileOpen(false);
                }}
                className="relative p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {roleNotifications.length > 0 && (
                  <span className="absolute -top-1 -right-1 px-1 min-w-[16px] h-4 rounded-md bg-rose-600 text-white text-[10px] font-black flex items-center justify-center tabular-nums">
                    {roleNotifications.length}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xl p-4 z-50">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                    <p className="text-xs font-bold text-slate-900 dark:text-white">
                      {lang === 'bn' ? 'নোটিফিকেশন সেন্টার' : 'Notification Center'}
                    </p>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      className="text-xs font-semibold text-slate-400 hover:text-slate-700"
                    >
                      {lang === 'bn' ? 'বন্ধ' : 'Close'}
                    </button>
                  </div>
                  <div className="mt-2 max-h-64 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                    {roleNotifications.length === 0 ? (
                      <p className="py-6 text-center text-xs text-slate-400">
                        {lang === 'bn' ? 'কোনো নতুন নোটিফিকেশন নেই।' : 'No recent notifications.'}
                      </p>
                    ) : (
                      roleNotifications.map((n) => (
                        <div key={n.id} className="py-2.5 text-xs">
                          <p className="font-bold text-slate-900 dark:text-white">{n.title}</p>
                          <p className="text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">{n.message}</p>
                          <p className="text-[10px] text-slate-400 mt-1 tabular-nums">
                            {n.createdDate} · {n.senderName}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((p) => !p);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2 pl-2 pr-2.5 py-1 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                {user?.photo ? (
                  <img
                    src={user.photo}
                    alt={user.name}
                    className="w-7 h-7 rounded-lg object-cover bg-slate-200"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-lg bg-[#0A1E45] text-white text-xs font-black flex items-center justify-center">
                    {(user?.name || 'U').charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="hidden md:block text-left leading-tight">
                  <p className="text-xs font-bold text-slate-900 dark:text-white max-w-[110px] truncate">
                    {user?.name || 'User'}
                  </p>
                  <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">{roleLabel}</p>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xl p-2 z-50 text-xs">
                  <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800">
                    <p className="font-bold text-slate-900 dark:text-white truncate">{user?.name}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {user?.email || user?.userId}
                    </p>
                  </div>
                  <Link
                    to="/"
                    onClick={() => setProfileOpen(false)}
                    className="mt-1 flex items-center justify-between px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold"
                  >
                    <span>{lang === 'bn' ? 'পাবলিক ওয়েবসাইট' : 'Public Website'}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 dark:text-rose-400 font-bold"
                  >
                    <span>{lang === 'bn' ? 'লগআউট' : 'Sign Out'}</span>
                    <LogOut className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Body */}
        <main className="flex-1 p-4 sm:p-6 space-y-5 max-w-[1440px] w-full mx-auto">
          {/* Breadcrumbs */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-1.5 font-semibold">
              <Link to="/" className="hover:text-[#0066FF]">RBMB Smart School</Link>
              <ChevronRight className="w-3.5 h-3.5" />
              <span>{roleLabel}</span>
              {activeNav && (
                <>
                  <ChevronRight className="w-3.5 h-3.5" />
                  <span className="font-bold text-slate-900 dark:text-white">{activeNav.label}</span>
                </>
              )}
            </div>
            <span className="font-semibold tabular-nums">{getDhakaTodayISO()}</span>
          </div>

          {/* Campus Royal Blue Hero Banner */}
          {showHeroBanner && (
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0A3CC4] via-[#0B54EB] to-[#1A73E8] text-white p-5 sm:p-6">
              {bannerImage && (
                <img
                  src={bannerImage}
                  alt={t(settings.name)}
                  className="absolute inset-0 w-full h-full object-cover opacity-20 mix-blend-luminosity pointer-events-none"
                />
              )}
              <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <span className="inline-block px-3 py-1 rounded-lg bg-white/20 text-[11px] font-bold tracking-wide mb-2">
                    {lang === 'bn'
                      ? `স্বাগতম, ${user?.name || roleLabel}`
                      : `Welcome Back, ${user?.name || roleLabel}`}
                  </span>
                  <h1 className="text-xl sm:text-2xl font-black tracking-tight">
                    {heroTitle || t(settings.name) || 'RBMB Smart School'}
                  </h1>
                  <p className="text-xs sm:text-sm text-blue-100 mt-0.5 font-medium">
                    {heroSubtitle ||
                      (lang === 'bn'
                        ? 'শিক্ষা, শৃঙ্খলা ও ডিজিটাল ব্যবস্থাপনায় স্মার্ট স্কুল ইআরপি'
                        : 'Empowering Education, Building a Better Future')}
                  </p>
                </div>

                <div className="bg-slate-950/35 backdrop-blur border border-white/15 rounded-xl px-4 py-2.5 text-xs space-y-1 shrink-0 tabular-nums">
                  <div className="flex items-center gap-2 font-bold">
                    <Calendar className="w-3.5 h-3.5 text-blue-200" />
                    <span>{getDhakaTodayISO()}</span>
                  </div>
                  <div className="flex items-center gap-2 text-blue-100 font-semibold">
                    <Clock className="w-3.5 h-3.5 text-blue-200" />
                    <span>{clockText}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {children}
        </main>
      </div>
    </div>
  );
};

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'danger',
  onConfirm,
  onCancel,
}) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[260] flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={onCancel} />
      <div className="relative w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl p-6 space-y-4">
        <div className="flex items-start gap-3">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              tone === 'danger'
                ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-600'
                : 'bg-blue-50 dark:bg-blue-950/60 text-[#0066FF]'
            }`}
          >
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-black text-slate-900 dark:text-white">{title}</h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">{message}</p>
          </div>
        </div>
        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2 rounded-xl text-xs font-bold text-white ${
              tone === 'danger' ? 'bg-rose-600 hover:bg-rose-700' : 'bg-[#0066FF] hover:bg-blue-700'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

export const EmptyState: React.FC<{ title: string; subtitle?: string; icon?: React.ReactNode }> = ({
  title,
  subtitle,
  icon,
}) => (
  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center flex flex-col items-center justify-center">
    {icon && (
      <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mb-3">
        {icon}
      </div>
    )}
    <p className="text-sm font-bold text-slate-800 dark:text-slate-200">{title}</p>
    {subtitle && <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm">{subtitle}</p>}
  </div>
);
