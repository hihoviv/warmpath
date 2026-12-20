import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useOnline } from '../hooks/useOnline';
import { QuickSearch, openSearch } from './QuickSearch';
import { ShareDialog } from './ShareDialog';
import { Welcome } from './Welcome';
import { CalendarDays, ClipboardCheck, CloudSnow, FileText, Home, ListChecks, Menu, Moon, Search, Sun, WifiOff, Settings as Cog, Snowflake, Users, X, Compass } from 'lucide-react';
import { useStore } from '../store/AppStore';
import { Avatar } from './ui';
import { DemoGuide } from './DemoGuide';
import { Toast } from './Toast';

const NAV = [
  { to: '/', label: 'Today', icon: Home },
  { to: '/week', label: 'This week', icon: ListChecks },
  { to: '/appointments', label: 'Appointments', icon: CalendarDays },
  { to: '/winter', label: 'Winter planning', icon: Snowflake },
  { to: '/storm-plan', label: 'Storm plan', icon: CloudSnow },
  { to: '/care-team', label: 'Care team', icon: Users },
  { to: '/checklists', label: 'Checklists', icon: ClipboardCheck },
  { to: '/prep', label: 'Prep sheet', icon: FileText },
  { to: '/settings', label: 'Settings', icon: Cog },
];

// Same mark as public/favicon.svg: a snowy path leading to a warm light.
export function Logo() {
  const id = useId(); // gradient ids must be unique: the logo renders in several places
  return (
    <span className="flex items-center gap-2.5">
      <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden>
        <defs>
          <radialGradient id={`${id}g`}><stop offset="0" stopColor="#F7B267" stopOpacity="0.55" /><stop offset="1" stopColor="#F7B267" stopOpacity="0" /></radialGradient>
          <linearGradient id={`${id}r`} x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#7FB5B0" /><stop offset="1" stopColor="#C9E3DF" /></linearGradient>
        </defs>
        <rect width="32" height="32" rx="7" fill="#1B2A41" />
        <circle cx="20.5" cy="10.5" r="8" fill={`url(#${id}g)`} />
        <path d="M5 32C7 25 21 25 19.6 17h1.6C24.5 25.5 15 26 16.5 32Z" fill={`url(#${id}r)`} />
        <circle cx="20.5" cy="10.5" r="3.4" fill="#F7B267" />
        <circle cx="8" cy="8" r="1.1" fill="#F3E9D8" />
        <circle cx="11.5" cy="13" r="0.8" fill="#F3E9D8" opacity="0.75" />
        <circle cx="27" cy="20" r="0.9" fill="#F3E9D8" opacity="0.8" />
        <circle cx="13" cy="5" r="0.7" fill="#F3E9D8" opacity="0.65" />
      </svg>
      <span className="display text-xl font-medium tracking-tight">WarmPath</span>
    </span>
  );
}

function PerspectiveSwitch() {
  const { data, me, setSettings } = useStore();
  return (
    <div>
      <label htmlFor="perspective" className="eyebrow mb-1.5 block">Viewing as</label>
      <div className="flex items-center gap-2 rounded-md border border-line bg-card px-2 py-1.5">
        <Avatar person={me} size={26} />
        <select
          id="perspective"
          className="w-full bg-transparent text-sm font-medium focus:outline-none"
          value={me.id}
          onChange={(e) => setSettings({ perspectiveId: e.target.value })}
        >
          {data.people.map((p) => (
            <option key={p.id} value={p.id}>{p.name} ({p.role === 'patient' ? 'patient' : p.relation.toLowerCase()})</option>
          ))}
        </select>
      </div>
      <p className="mt-1.5 text-xs leading-snug text-ink-faint">Simulated profiles on this device. Switching shows each person's view; nothing syncs between devices.</p>
    </div>
  );
}

function SideNav({ onNavigate }: { onNavigate?: () => void }) {
  const { data, setSettings } = useStore();
  const openRequests = data.tasks.filter((t) => t.status === 'open' && !t.assigneeId).length;
  const { pathname } = useLocation();
  const navRef = useRef<HTMLElement>(null);
  const [pill, setPill] = useState<{ top: number; height: number; animate: boolean } | null>(null);

  // Measure the active link so the highlight pill can glide to it. Re-measured when
  // the page or the text size changes (a ResizeObserver catches the latter).
  useLayoutEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const measure = () => {
      const active = nav.querySelector<HTMLElement>('a[aria-current="page"]');
      // No glide on first appearance, only between pages.
      setPill((prev) => (active ? { top: active.offsetTop, height: active.offsetHeight, animate: !!prev } : null));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(nav);
    return () => ro.disconnect();
  }, [pathname]);

  return (
    <div className="flex h-full flex-col gap-6">
      <button onClick={() => { onNavigate?.(); openSearch(); }} className="-mb-3 flex items-center gap-2 rounded-xl border border-line bg-card px-3 py-2 text-sm text-ink-faint shadow-[0_1px_2px_rgb(var(--shadow-color)/0.05)] transition-colors hover:border-ink-faint/50 hover:text-ink">
        <Search size={15} aria-hidden /> Search
        <kbd className="ml-auto rounded border border-line px-1.5 font-sans text-[0.7rem]" aria-hidden>{/Mac|iPhone|iPad/.test(navigator.platform) ? '⌘K' : 'Ctrl K'}</kbd>
      </button>
      <nav ref={navRef} aria-label="Main" className="relative flex flex-col gap-0.5">
        {pill && <span aria-hidden className="nav-pill absolute inset-x-0 rounded-xl transition-[transform,height] duration-300 [transition-timing-function:var(--ease-out)]" style={{ top: 0, height: pill.height, transform: `translateY(${pill.top}px)`, transitionDuration: pill.animate ? undefined : '0s' }} />}
        {NAV.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            onClick={onNavigate}
            className={({ isActive }) =>
              `relative flex items-center gap-3 rounded-xl px-3 py-2 text-[0.95rem] transition-colors duration-200 ${isActive ? 'font-medium text-paper nav-active' : 'text-ink-soft hover:bg-card/70 hover:text-ink'}`
            }
          >
            <Icon size={18} strokeWidth={1.75} aria-hidden />
            {label}
            {to === '/care-team' && openRequests > 0 && <span className="ml-auto rounded-full bg-amber-wash px-1.5 text-xs font-semibold text-amber" aria-label={`${openRequests} open help requests`}>{openRequests}</span>}
          </NavLink>
        ))}
      </nav>
      <div className="mt-auto space-y-4">
        <ThemeSwitch />
        {!data.settings.showGuide && (
          <button className="btn-secondary w-full" onClick={() => setSettings({ showGuide: true })}>
            <Compass size={16} /> Show demo guide
          </button>
        )}
        <PerspectiveSwitch />
      </div>
    </div>
  );
}

export function Layout({ children }: { children: ReactNode }) {
  const { data: { settings }, saveError } = useStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const firstLoad = useRef(true);
  const online = useOnline();
  const { pathname } = useLocation();

  // Apply accessibility preferences to the whole document.
  useEffect(() => {
    const html = document.documentElement;
    html.style.setProperty('--scale', String(settings.textScale));
    html.classList.toggle('hc', settings.highContrast);
    html.classList.toggle('rm', settings.reducedMotion);
    // "System" follows the device's light/dark setting, live.
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const applyTheme = () => html.classList.toggle('dark', settings.theme === 'dark' || (settings.theme === 'system' && media.matches));
    applyTheme();
    media.addEventListener('change', applyTheme);
    return () => media.removeEventListener('change', applyTheme);
  }, [settings.textScale, settings.highContrast, settings.reducedMotion, settings.theme]);

  // On navigation: reset scroll, name the tab after the page, and move focus to the
  // page heading so screen-reader and keyboard users land on the new content.
  useEffect(() => {
    window.scrollTo(0, 0);
    setMenuOpen(false);
    const apply = () => {
      const h1 = document.querySelector<HTMLElement>('main h1');
      // The home page heading is a greeting, so its tab shows just the app name.
      document.title = h1 && pathname !== '/' ? `${h1.textContent} · WarmPath` : 'WarmPath';
      if (h1 && !firstLoad.current) { h1.tabIndex = -1; h1.focus({ preventScroll: true }); }
      firstLoad.current = false;
      return !!h1;
    };
    // Chart pages load on demand, so their heading may appear a moment later.
    const t = setTimeout(() => apply() || setTimeout(apply, 500), 50);
    return () => clearTimeout(t);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenuOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  return (
    <div className="min-h-screen">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-ink focus:px-4 focus:py-2 focus:text-paper">Skip to main content</a>

      {/* Desktop sidebar */}
      <aside className="sidebar no-print fixed inset-y-0 left-0 hidden w-64 flex-col border-r border-line/70 px-4 py-6 backdrop-blur lg:flex">
        <div className="mb-8 px-2"><Logo /></div>
        <SideNav />
      </aside>

      {/* Mobile top bar */}
      <header className="no-print sticky top-0 z-30 flex items-center justify-between border-b border-line bg-paper/90 px-4 py-3 backdrop-blur lg:hidden">
        <Logo />
        <span className="flex">
          <button className="btn-ghost px-2" onClick={openSearch} aria-label="Search"><Search size={20} /></button>
          <button className="btn-ghost px-2" onClick={() => setMenuOpen(true)} aria-label="Open menu" aria-expanded={menuOpen}><Menu size={22} /></button>
        </span>
      </header>
      {menuOpen && (
        <div className="no-print fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="absolute inset-0 bg-ink/30 [animation:fade-in_0.2s_ease-out]" onClick={() => setMenuOpen(false)} />
          <div className="absolute inset-y-0 right-0 flex w-72 flex-col bg-paper px-4 py-5 shadow-xl [animation:slide-in-right_0.3s_var(--ease-out)]">
            <div className="mb-6 flex items-center justify-between px-2">
              <Logo />
              <button className="btn-ghost px-2" onClick={() => setMenuOpen(false)} aria-label="Close menu" autoFocus><X size={20} /></button>
            </div>
            <SideNav onNavigate={() => setMenuOpen(false)} />
          </div>
        </div>
      )}

      {/* Phone tab bar: the four most used pages in thumb reach, plus the full menu. */}
      <nav aria-label="Quick" className="tabbar no-print fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 grid grid-cols-5 rounded-2xl border border-line/70 p-1.5 lg:hidden">
        {NAV.filter((n) => ['/', '/week', '/appointments', '/care-team'].includes(n.to)).map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[0.68rem] font-medium transition-colors ${isActive ? 'tab-active' : 'text-ink-soft'}`}>
            <Icon size={20} strokeWidth={1.8} aria-hidden />
            {label === 'Appointments' ? 'Calendar' : label === 'This week' ? 'Week' : label}
          </NavLink>
        ))}
        <button onClick={() => setMenuOpen(true)} className="flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[0.68rem] font-medium text-ink-soft" aria-expanded={menuOpen}>
          <Menu size={20} strokeWidth={1.8} aria-hidden /> More
        </button>
      </nav>

      <main id="main" className="px-4 pb-32 pt-6 sm:px-6 lg:ml-64 lg:px-10 lg:pt-10">
        <div className="mx-auto max-w-6xl">
          {saveError && (
            <p role="alert" className="no-print mb-4 rounded-md border border-danger/40 bg-danger/5 px-4 py-2 text-sm text-danger">
              Changes could not be saved on this device (storage may be full or disabled). They will be lost when you close the page.
            </p>
          )}
          {/* key restarts the entrance animation on every page change */}
          {!online && (
            <p role="status" className="no-print mb-5 flex items-start gap-2 rounded-md border border-line bg-mist px-4 py-2.5 text-sm text-ink-soft">
              <WifiOff size={16} className="mt-0.5 shrink-0" aria-hidden />
              <span><strong className="font-semibold text-ink">You're offline.</strong> WarmPath still works, and changes are saved on this device. Live weather shows the last forecast downloaded.</span>
            </p>
          )}
          <div key={pathname} className="page">{children}</div>
        </div>
      </main>
      <DemoGuide />
      <QuickSearch pages={NAV} />
      <ShareDialog />
      <Welcome />
      <Toast />
    </div>
  );
}

function ThemeSwitch() {
  const { data, setSettings } = useStore();
  const t = data.settings.theme;
  const dark = t === 'dark' || (t === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  return (
    <button className="btn-ghost w-full justify-start" onClick={() => setSettings({ theme: dark ? 'light' : 'dark' })} aria-pressed={dark}>
      {dark ? <Sun size={16} aria-hidden /> : <Moon size={16} aria-hidden />} {dark ? 'Light mode' : 'Dark mode'}
      {data.settings.theme === 'system' && <span className="ml-auto text-xs text-ink-faint">(device)</span>}
    </button>
  );
}
