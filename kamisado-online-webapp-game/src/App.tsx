import { Link, Route, Routes, useLocation } from 'react-router-dom';
import Home from './pages/Home.js';
import Play from './pages/Play.js';
import Academy from './pages/Academy.js';
import Room from './pages/Room.js';
import DailyPuzzle from './pages/DailyPuzzle.js';
import Campaign from './pages/Campaign.js';
import { SettingsMenu } from './components/SettingsMenu.js';
import { Icon, IconName } from './components/ui/Icon.js';
import { BURLEY_SHOP } from './lib/links.js';
import { useOnline } from './lib/useOnline.js';
import { ShellProvider, useShell } from './lib/shell.js';

const NAV: { to: string; match: (path: string) => boolean; label: string; icon: IconName }[] = [
  { to: '/play', match: (p) => p.startsWith('/play') || p.startsWith('/room'), label: 'Play', icon: 'play' },
  { to: '/series', match: (p) => p.startsWith('/series'), label: 'Sumo series', icon: 'layers' },
  { to: '/campaign', match: (p) => p.startsWith('/campaign'), label: 'Campaign', icon: 'trophy' },
  { to: '/puzzle', match: (p) => p.startsWith('/puzzle'), label: 'Puzzle', icon: 'puzzle' },
  { to: '/academy', match: (p) => p.startsWith('/academy'), label: 'Learn', icon: 'book' },
];

function Logo({ size }: { size: number }) {
  return <img src={`${import.meta.env.BASE_URL}icon.svg`} width={size} height={size} alt="" className="shrink-0" />;
}

/** The line at the top of every page: this is a fan project, and here is the real thing. */
function TributeBanner() {
  return (
    <aside className="flex h-[var(--banner-h)] items-center justify-center bg-gold px-3 text-center text-xs font-semibold leading-tight text-gold-ink sm:text-[13px]" aria-label="About this project" data-testid="tribute-banner">
      <p>
        Unofficial, free fan project, not linked to Burley Games. Game design: Peter Burley.{' '}
        <a href={BURLEY_SHOP} target="_blank" rel="noopener noreferrer" className="whitespace-nowrap font-extrabold underline underline-offset-2">
          Buy the real game
        </a>
      </p>
    </aside>
  );
}

function OfflineChip() {
  const online = useOnline();
  if (online) return null;
  return (
    <span className="chip bg-amber-500/15 text-amber-200" role="status" data-testid="offline-chip" title="You are offline: the computer, campaign and puzzles still work; online rooms need a connection.">
      Offline
    </span>
  );
}

function Shell() {
  const { pathname } = useLocation();
  const { immersive } = useShell();

  return (
    <div className="min-h-screen lg:pl-[var(--sidebar-w)]">
      <TributeBanner />

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[var(--sidebar-w)] flex-col bg-sumi-950 lg:flex" aria-label="Sidebar">
        <Link to="/" className="flex h-16 items-center gap-2.5 px-4 xl:px-5" aria-label="Kamisado home">
          <Logo size={38} />
          <span className="hidden font-brand text-[22px] font-extrabold tracking-wide text-paper xl:inline">Kamisado</span>
        </Link>
        <nav className="mt-2 flex flex-col gap-0.5 px-2" aria-label="Main">
          {NAV.map((item) => {
            const active = item.match(pathname);
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={active ? 'page' : undefined}
                className={`group flex flex-col items-center gap-1 rounded-lg px-2 py-2.5 text-[11px] font-bold transition xl:flex-row xl:gap-3 xl:px-3 xl:text-[15px] ${
                  active ? 'bg-sumi-850 text-paper' : 'text-paper-muted hover:bg-sumi-900 hover:text-paper'
                }`}
              >
                <Icon name={item.icon} size={22} className={active ? 'text-gold' : 'text-paper-faint transition group-hover:text-paper-muted'} />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto flex flex-col items-center gap-2 px-2 pb-4 xl:items-stretch">
          <OfflineChip />
          <SettingsMenu placement="sidebar" />
        </div>
      </aside>

      {/* Phone/tablet top bar */}
      <header className="sticky top-0 z-30 flex h-12 items-center justify-between gap-3 bg-sumi-950 px-3 lg:hidden">
        <Link to="/" className="flex items-center gap-2" aria-label="Kamisado home">
          <Logo size={28} />
          <span className="font-brand text-lg font-extrabold tracking-wide text-paper">Kamisado</span>
        </Link>
        <div className="flex items-center gap-2">
          <OfflineChip />
          <SettingsMenu placement="topbar" />
        </div>
      </header>

      <main className={immersive ? 'pb-16 lg:pb-0' : 'pb-20 lg:pb-0'}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/play" element={<Play series={false} />} />
          <Route path="/series" element={<Play series />} />
          <Route path="/campaign" element={<Campaign />} />
          <Route path="/academy" element={<Academy />} />
          <Route path="/room" element={<Room />} />
          <Route path="/room/:roomId" element={<Room />} />
          <Route path="/puzzle" element={<DailyPuzzle />} />
        </Routes>
      </main>

      {/* Phone tab bar (a live game swaps it for its own action bar). */}
      {!immersive && (
        <nav className="fixed inset-x-0 bottom-0 z-30 flex bg-sumi-950 pb-[env(safe-area-inset-bottom)] lg:hidden" aria-label="Main">
          {NAV.map((item) => {
            const active = item.match(pathname);
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={active ? 'page' : undefined}
                className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-bold transition ${active ? 'text-paper' : 'text-paper-faint'}`}
              >
                <Icon name={item.icon} size={22} className={active ? 'text-gold' : ''} />
                <span className="max-w-full truncate px-0.5">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ShellProvider>
      <Shell />
    </ShellProvider>
  );
}
