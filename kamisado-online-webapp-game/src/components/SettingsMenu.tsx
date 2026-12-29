import { useEffect, useRef, useState } from 'react';
import { useMuted, useSymbolsEnabled } from '../lib/usePreferences.js';
import { Icon } from './ui/Icon.js';

export function Toggle({ label, hint, on, onChange, testId }: { label: string; hint?: string; on: boolean; onChange: (next: boolean) => void; testId?: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} data-testid={testId} className="row-btn justify-between gap-4">
      <span className="min-w-0">
        <span className="block text-sm font-bold text-paper">{label}</span>
        {hint && <span className="block text-xs text-paper-muted">{hint}</span>}
      </span>
      <span className={`relative h-6 w-11 shrink-0 rounded-full transition ${on ? 'bg-gold' : 'bg-sumi-500'}`}>
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? 'left-[22px]' : 'left-0.5'}`} />
      </span>
    </button>
  );
}

/** Settings popover: sound + colourblind symbols, shared app-wide. */
export function SettingsMenu({ placement }: { placement: 'sidebar' | 'topbar' }) {
  const [open, setOpen] = useState(false);
  const [muted, setMuted] = useMuted();
  const [symbols, setSymbols] = useSymbolsEnabled();
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const sidebar = placement === 'sidebar';
  return (
    <div className="relative" ref={rootRef}>
      <button
        type="button"
        className={sidebar ? 'flex w-full flex-col items-center gap-1 rounded-lg px-2 py-2.5 text-[11px] font-bold text-paper-muted transition hover:bg-sumi-900 hover:text-paper xl:flex-row xl:gap-3 xl:px-3 xl:text-[15px]' : 'icon-btn'}
        aria-label="Settings"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        data-testid="settings-button"
      >
        <Icon name="gear" size={22} className={sidebar ? 'text-paper-faint' : ''} />
        {sidebar && <span>Settings</span>}
      </button>
      {open && (
        <div
          className={`panel-raised absolute z-50 w-72 animate-pop-in p-1.5 ${sidebar ? 'bottom-0 left-full ml-2' : 'right-0 top-12'}`}
          role="group"
          aria-label="Settings"
        >
          <Toggle label="Sound effects" hint={muted ? 'Muted' : 'On'} on={!muted} onChange={(next) => setMuted(!next)} testId="toggle-sound" />
          <Toggle label="Colour symbols" hint="An emblem for each colour, for colourblind play" on={symbols} onChange={setSymbols} testId="toggle-symbols" />
        </div>
      )}
    </div>
  );
}
