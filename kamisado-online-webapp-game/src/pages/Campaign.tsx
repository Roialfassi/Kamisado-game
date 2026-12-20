import { useState } from 'react';
import { MatchFormat, MATCH_FORMAT_POINTS } from '@kamisado/engine';
import { LEVEL_INFO } from '../ai/botClient.js';
import { GameScreen } from '../components/GameScreen.js';
import { GameSetupValue } from '../components/PlaySetup.js';
import { SideToken } from '../components/PlayerBar.js';
import { Hanko } from '../components/ui/Hanko.js';
import { Icon } from '../components/ui/Icon.js';
import { STAGES, Stage, currentStageIndex, isUnlocked, loadBeaten, markBeaten, resetCampaign } from '../lib/campaign.js';
import { stageSeal } from '../lib/opponents.js';
import { PlayerSide } from '@kamisado/engine';

function setupFor(stage: Stage): GameSetupValue {
  const human = stage.humanSide === 'BLACK';
  return {
    format: stage.format,
    black: human ? 'HUMAN' : stage.level,
    gold: human ? stage.level : 'HUMAN',
    timeControl: null,
    blunderGuard: false,
  };
}

function formatLabel(stage: Stage): string {
  return stage.format === MatchFormat.SINGLE_ROUND ? 'Single game' : `Sumo series, first to ${MATCH_FORMAT_POINTS[stage.format]}`;
}

export default function Campaign() {
  const [beaten, setBeaten] = useState(loadBeaten);
  const [playing, setPlaying] = useState<{ index: number; attempt: number } | null>(null);
  const current = currentStageIndex(beaten);
  const finished = current >= STAGES.length;
  const [picked, setPicked] = useState(() => Math.min(current, STAGES.length - 1));

  if (playing) {
    const stage = STAGES[playing.index]!;
    const next = STAGES[playing.index + 1];
    return (
      <GameScreen
        key={`${stage.id}-${playing.attempt}`}
        setup={setupFor(stage)}
        opponent={{ name: stage.name, tag: stage.title, seal: stageSeal(stage.id, stage.level) }}
        exitLabel="Back to the campaign"
        onExitSetup={() => setPlaying(null)}
        campaign={{
          onMatchEnd: (won) => {
            if (won) setBeaten(markBeaten(stage.id));
          },
          matchNote: (won) => `“${won ? stage.win : stage.lose}”`,
          matchActions: (won, compact) => (
            <>
              {won && next ? (
                <button className={`btn btn-primary ${compact ? 'flex-1' : 'w-full py-3'}`} onClick={() => setPlaying({ index: playing.index + 1, attempt: 0 })} data-testid="next-opponent">
                  <Icon name="sword" size={18} /> Next: {next.name}
                </button>
              ) : !won ? (
                <button className={`btn btn-primary ${compact ? 'flex-1' : 'w-full py-3'}`} onClick={() => setPlaying({ index: playing.index, attempt: playing.attempt + 1 })} data-testid="try-again">
                  <Icon name="refresh" size={18} /> Try again
                </button>
              ) : null}
              {!compact && (
                <button className="btn btn-ghost w-full" onClick={() => setPlaying(null)} data-testid="back-to-ladder">
                  Back to the campaign
                </button>
              )}
            </>
          ),
        }}
      />
    );
  }

  const stage = STAGES[picked]!;
  const pickedOpen = isUnlocked(beaten, picked);
  const pickedDone = beaten.includes(stage.id);

  return (
    <div className="mx-auto max-w-5xl px-3 py-5 lg:px-6 lg:py-8">
      <header className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-brand text-3xl font-extrabold text-paper sm:text-4xl">The Dragon&apos;s Ascent</h1>
          <p className="mt-1 text-[15px] text-paper-muted">Ten opponents, each stronger than the last. Beat one to unlock the next.</p>
        </div>
        <div className="w-full max-w-[14rem]">
          <div className="flex items-baseline justify-between text-sm">
            <span className="font-semibold text-paper-muted">Progress</span>
            <span className="font-extrabold tabular-nums text-paper" data-testid="campaign-progress">
              {beaten.length} of {STAGES.length} defeated
            </span>
          </div>
          <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-sumi-700" role="progressbar" aria-valuemin={0} aria-valuemax={STAGES.length} aria-valuenow={beaten.length} aria-label="Campaign progress">
            <div className="h-full rounded-full bg-gold transition-all" style={{ width: `${(beaten.length / STAGES.length) * 100}%` }} />
          </div>
        </div>
      </header>

      {finished && (
        <p className="mb-5 flex items-center gap-3 rounded-lg bg-sumi-700 px-4 py-3 text-[15px] font-bold text-gold ring-1 ring-gold/40" data-testid="campaign-complete">
          <Hanko seal={{ kanji: '龍', ink: '#151210', glyph: '#f0b43c' }} size={32} /> You are the Dragon Master.
        </p>
      )}

      <div className="grid gap-4 lg:grid-cols-[1fr_22rem]">
        {/* Selected opponent */}
        <aside className="panel order-first h-fit overflow-hidden lg:sticky lg:top-6 lg:order-last" aria-label="Selected opponent">
          <div className="flex items-center gap-4 bg-sumi-850/60 p-4">
            <Hanko seal={stageSeal(stage.id, stage.level)} size={72} tilt className={pickedOpen ? '' : 'grayscale'} />
            <div className="min-w-0">
              <p className="text-xs font-bold text-paper-faint">Opponent {picked + 1} of {STAGES.length}</p>
              <h2 className="truncate text-2xl font-extrabold text-paper">{stage.name}</h2>
              <p className="text-sm font-semibold text-paper-muted">{stage.title}</p>
            </div>
          </div>
          <div className="space-y-4 p-4">
            <p className="rounded-lg bg-sumi-850 px-3 py-2.5 text-[15px] italic leading-relaxed text-paper">“{stage.blurb}”</p>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
              <dt className="font-semibold text-paper-faint">Strength</dt>
              <dd className="font-bold text-paper">{LEVEL_INFO[stage.level].label}</dd>
              <dt className="font-semibold text-paper-faint">Format</dt>
              <dd className="font-bold text-paper">{formatLabel(stage)}</dd>
              <dt className="font-semibold text-paper-faint">You play</dt>
              <dd className="flex items-center gap-1.5 font-bold text-paper">
                <SideToken side={stage.humanSide === 'BLACK' ? PlayerSide.BLACK : PlayerSide.GOLD} size={16} /> {stage.humanSide === 'BLACK' ? 'Black' : 'Gold'}
              </dd>
            </dl>
            {pickedOpen ? (
              <button className="btn btn-primary btn-xl w-full" onClick={() => setPlaying({ index: picked, attempt: 0 })} data-testid={`play-${stage.id}`}>
                {pickedDone ? 'Play again' : 'Challenge'}
              </button>
            ) : (
              <p className="flex items-center gap-2 rounded-lg bg-sumi-850 px-3 py-3 text-sm font-semibold text-paper-muted">
                <Icon name="lock" size={16} /> Beat {STAGES[picked - 1]!.name} to unlock.
              </p>
            )}
          </div>
        </aside>

        {/* The ladder */}
        <ol className="panel divide-y divide-sumi-500/50 overflow-hidden" aria-label="Opponents">
          {STAGES.map((s, i) => {
            const done = beaten.includes(s.id);
            const open = isUnlocked(beaten, i);
            const isCurrent = i === current;
            const on = i === picked;
            return (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => setPicked(i)}
                  aria-current={on ? 'true' : undefined}
                  className={`flex w-full items-center gap-3.5 px-4 py-3 text-left transition ${on ? 'bg-sumi-600' : 'hover:bg-sumi-600/50'}`}
                  data-testid={`stage-${s.id}`}
                  data-state={done ? 'beaten' : open ? 'open' : 'locked'}
                >
                  <span className="w-6 shrink-0 text-right text-sm font-bold tabular-nums text-paper-faint">{i + 1}</span>
                  <span className="relative">
                    <Hanko seal={stageSeal(s.id, s.level)} size={44} className={open ? '' : 'opacity-40 grayscale'} />
                    {done && (
                      <span className="absolute -bottom-1 -right-1 grid h-5 w-5 place-items-center rounded-full bg-jade text-sumi-900 ring-2 ring-sumi-700">
                        <Icon name="check" size={13} strokeWidth={3.5} />
                      </span>
                    )}
                    {!open && (
                      <span className="absolute inset-0 grid place-items-center text-paper">
                        <Icon name="lock" size={18} />
                      </span>
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={`block truncate text-[16px] font-extrabold ${open ? 'text-paper' : 'text-paper-faint'}`}>{s.name}</span>
                    <span className="block truncate text-[13px] font-medium text-paper-faint">
                      {s.title} · {LEVEL_INFO[s.level].label}
                    </span>
                  </span>
                  {isCurrent && !finished && <span className="chip bg-gold text-gold-ink">Next</span>}
                  {s.format !== MatchFormat.SINGLE_ROUND && <span className="chip hidden sm:inline-flex">Series</span>}
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      {beaten.length > 0 && (
        <div className="mt-6 text-center">
          <button
            className="text-xs font-semibold text-paper-faint underline-offset-2 hover:text-paper-muted hover:underline"
            onClick={() => {
              if (window.confirm('Reset your campaign progress?')) {
                resetCampaign();
                setBeaten([]);
                setPicked(0);
              }
            }}
            data-testid="reset-campaign"
          >
            Reset progress
          </button>
        </div>
      )}
    </div>
  );
}
