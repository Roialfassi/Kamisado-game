import { ReactNode } from 'react';
import { MATCH_FORMAT_POINTS, MatchFormat, PlayerSide } from '@kamisado/engine';
import { BOT_LEVELS, BotLevel, LEVEL_INFO } from '../ai/botClient.js';
import { BOT_SEAL } from '../lib/opponents.js';
import { TIME_CONTROLS, TimeControlChoice } from '../lib/timeControl.js';
import { Controller } from '../state/useKamisadoGame.js';
import { PanelHeader } from './GameLayout.js';
import { SideToken } from './PlayerBar.js';
import { Toggle } from './SettingsMenu.js';
import { Hanko } from './ui/Hanko.js';
import { Icon, IconName } from './ui/Icon.js';
import { Segmented } from './ui/Segmented.js';

export interface GameSetupValue {
  format: MatchFormat;
  black: Controller;
  gold: Controller;
  timeControl: TimeControlChoice;
  /** Warn before a move that lets the opponent win at once (vs-computer games). */
  blunderGuard: boolean;
}

export type OpponentKind = 'computer' | 'local' | 'online';
export type SidePick = 'BLACK' | 'GOLD' | 'RANDOM';

export interface SetupDraft {
  kind: OpponentKind;
  bot: BotLevel;
  side: SidePick;
  timeId: string;
  blunderGuard: boolean;
  format: MatchFormat;
}

export const SERIES_FORMATS = [MatchFormat.STANDARD, MatchFormat.LONG, MatchFormat.MARATHON] as const;
const SERIES_LABEL: Record<string, string> = { [MatchFormat.STANDARD]: 'Short', [MatchFormat.LONG]: 'Long', [MatchFormat.MARATHON]: 'Marathon' };

/** Turns the draft into a concrete setup (a random side is decided here). */
export function resolveSetup(draft: SetupDraft): GameSetupValue {
  const timeControl = TIME_CONTROLS.find((tc) => tc.id === draft.timeId) ?? null;
  if (draft.kind === 'local') return { format: draft.format, black: 'HUMAN', gold: 'HUMAN', timeControl, blunderGuard: false };
  const mine: PlayerSide = draft.side === 'RANDOM' ? (Math.random() < 0.5 ? PlayerSide.BLACK : PlayerSide.GOLD) : (draft.side as PlayerSide);
  return {
    format: draft.format,
    black: mine === PlayerSide.BLACK ? 'HUMAN' : draft.bot,
    gold: mine === PlayerSide.GOLD ? 'HUMAN' : draft.bot,
    timeControl,
    blunderGuard: draft.blunderGuard,
  };
}

export function ctaLabel(draft: SetupDraft, series: boolean): string {
  return draft.kind === 'online' ? 'Create invite link' : series ? 'Start series' : 'Play';
}

function Section({ label, children, aside }: { label: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <section className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="label">{label}</h3>
        {aside && <span className="text-xs text-paper-faint">{aside}</span>}
      </div>
      {children}
    </section>
  );
}

function KindTile({ icon, label, on, onClick, testId }: { icon: IconName; label: string; on: boolean; onClick: () => void; testId: string }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={on}
      onClick={onClick}
      data-testid={testId}
      className={`flex flex-1 flex-col items-center gap-1.5 rounded-lg px-2 py-3 text-[13px] font-bold transition ${on ? 'bg-sumi-500 text-paper shadow-[0_3px_0_0_#1a1714]' : 'bg-sumi-850 text-paper-muted hover:bg-sumi-600 hover:text-paper'}`}
    >
      <Icon name={icon} size={22} className={on ? 'text-gold' : ''} />
      {label}
    </button>
  );
}

function Stars({ n }: { n: number }) {
  return (
    <span className="flex gap-0.5" aria-label={`${n} of 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} aria-hidden="true" className={`h-2 w-2 rotate-45 rounded-[1px] ${i <= n ? 'bg-gold' : 'bg-sumi-500'}`} />
      ))}
    </span>
  );
}

/** The right-hand "new game" panel: who you play, which side, the clock, then one big button. */
export function PlaySetup({
  series,
  draft,
  onChange,
  onStart,
  resume,
}: {
  series: boolean;
  draft: SetupDraft;
  onChange: (draft: SetupDraft) => void;
  onStart: () => void;
  /** An unfinished game card, shown above the options. */
  resume?: ReactNode;
}) {
  const set = <K extends keyof SetupDraft>(key: K, value: SetupDraft[K]) => onChange({ ...draft, [key]: value });
  const bot = LEVEL_INFO[draft.bot];
  const points = MATCH_FORMAT_POINTS[draft.format];

  const cta = ctaLabel(draft, series);

  return (
    <>
      <PanelHeader>
        <div className="flex items-center gap-2.5">
          <Icon name={series ? 'layers' : 'play'} size={20} className="text-gold" />
          <h1 className="text-[17px] font-extrabold text-paper">{series ? 'Set up a Sumo series' : 'Set up a new game'}</h1>
        </div>
      </PanelHeader>

      <div className="scroll-thin min-h-0 flex-1 space-y-5 overflow-y-auto p-4">
        {resume}

        {series && (
          <Section label="Series length" aside={`First to ${points} points`}>
            <p className="text-sm leading-relaxed text-paper-muted">
              Several rounds in a row. The tower that wins a round becomes a <strong className="text-paper">Sumo</strong>: it moves fewer squares but can shove an enemy tower back. Each round starts again from the home rows.
            </p>
            <Segmented
              ariaLabel="Series length"
              value={draft.format}
              onChange={(f) => set('format', f)}
              options={SERIES_FORMATS.map((f) => ({ value: f, label: `${SERIES_LABEL[f]} · ${MATCH_FORMAT_POINTS[f]}`, testId: `format-${f}` }))}
            />
          </Section>
        )}

        <Section label="Opponent">
          <div className="flex gap-2" role="radiogroup" aria-label="Opponent">
            <KindTile icon="cpu" label="Computer" on={draft.kind === 'computer'} onClick={() => set('kind', 'computer')} testId="kind-computer" />
            <KindTile icon="users" label="Play locally" on={draft.kind === 'local'} onClick={() => set('kind', 'local')} testId="kind-local" />
            <KindTile icon="globe" label="Friend online" on={draft.kind === 'online'} onClick={() => set('kind', 'online')} testId="kind-online" />
          </div>
        </Section>

        {draft.kind === 'computer' && (
          <>
            <div className="flex items-start gap-3 rounded-lg bg-sumi-850 p-3" data-testid="bot-card">
              <Hanko seal={BOT_SEAL[draft.bot]} size={56} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-lg font-extrabold leading-tight text-paper">{bot.label}</p>
                  <Stars n={bot.stars} />
                </div>
                <p className="mt-1 text-sm leading-snug text-paper-muted">{bot.blurb}</p>
              </div>
            </div>
            <div className="flex justify-between gap-1.5" role="radiogroup" aria-label="Computer strength">
              {BOT_LEVELS.map((level) => {
                const on = draft.bot === level;
                return (
                  <button
                    key={level}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    aria-label={LEVEL_INFO[level].label}
                    title={LEVEL_INFO[level].label}
                    onClick={() => set('bot', level)}
                    data-testid={`bot-${level}`}
                    className={`flex flex-1 flex-col items-center gap-1 rounded-lg p-1.5 transition ${on ? 'bg-sumi-500' : 'hover:bg-sumi-600'}`}
                  >
                    <Hanko seal={BOT_SEAL[level]} size={40} className={on ? '' : 'opacity-70 grayscale-[35%]'} />
                    <span className={`max-w-full truncate text-[11px] font-bold ${on ? 'text-paper' : 'text-paper-faint'}`}>{LEVEL_INFO[level].label.split(' ')[0]}</span>
                  </button>
                );
              })}
            </div>

            <Section label="I play">
              <div className="flex gap-2" role="radiogroup" aria-label="Your side">
                {(
                  [
                    { v: 'BLACK', label: 'Black', note: 'moves first' },
                    { v: 'RANDOM', label: 'Random', note: '' },
                    { v: 'GOLD', label: 'Gold', note: '' },
                  ] as const
                ).map((o) => {
                  const on = draft.side === o.v;
                  return (
                    <button
                      key={o.v}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => set('side', o.v)}
                      data-testid={`side-${o.v.toLowerCase()}`}
                      className={`flex flex-1 flex-col items-center gap-1 rounded-lg px-2 py-2.5 transition ${on ? 'bg-sumi-500 shadow-[0_3px_0_0_#1a1714]' : 'bg-sumi-850 hover:bg-sumi-600'}`}
                    >
                      {o.v === 'RANDOM' ? (
                        <span className="grid h-7 w-7 place-items-center">
                          <Icon name="dice" size={24} className={on ? 'text-gold' : 'text-paper-muted'} />
                        </span>
                      ) : (
                        <SideToken side={o.v as PlayerSide} size={28} />
                      )}
                      <span className={`text-[13px] font-bold ${on ? 'text-paper' : 'text-paper-muted'}`}>{o.label}</span>
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-paper-faint">Black makes the first move of the game.</p>
            </Section>
          </>
        )}

        {draft.kind !== 'online' && (
          <Section label="Clock" aside={TIME_CONTROLS.find((t) => t.id === draft.timeId)?.label}>
            <Segmented
              ariaLabel="Time control"
              value={draft.timeId}
              onChange={(v) => set('timeId', v)}
              options={[{ value: 'untimed', label: 'None', testId: 'time-untimed' }, ...TIME_CONTROLS.map((tc) => ({ value: tc.id, label: tc.label.split(' ')[0]!, testId: `time-${tc.id}` }))]}
            />
          </Section>
        )}

        {draft.kind === 'computer' && (
          <div className="-mx-3">
            <Toggle label="Blunder guard" hint="Ask before a move that lets the computer win straight away." on={draft.blunderGuard} onChange={(v) => set('blunderGuard', v)} testId="toggle-blunder-guard" />
            <p className="px-3 text-xs text-paper-faint">Hints and undo are available in games without a clock.</p>
          </div>
        )}

        {draft.kind === 'local' && <p className="text-sm leading-relaxed text-paper-muted">Two players share this screen and take turns. The board stays the same way up so both of you can see it.</p>}
        {draft.kind === 'online' && (
          <p className="text-sm leading-relaxed text-paper-muted">
            You get a link to a private room. Send it to a friend: when they open it, the game starts. Nobody needs an account.
          </p>
        )}
      </div>

      {/* phones: the button rides above the tab bar so it's reachable without scrolling */}
      <div className="sticky bottom-[calc(3.6rem+env(safe-area-inset-bottom))] z-10 rounded-b-lg border-t border-sumi-500/60 bg-sumi-900/95 p-3 backdrop-blur lg:static lg:bg-sumi-850/60">
        <button onClick={onStart} className="btn btn-primary btn-xl w-full" data-testid="start-game">
          {cta}
        </button>
      </div>
    </>
  );
}
