import { ReactNode, useEffect, useRef } from 'react';
import { GameState, GameStatus, MatchFormat, PlayerSide } from '@kamisado/engine';
import { Hanko } from './ui/Hanko.js';
import { Icon } from './ui/Icon.js';
import { SeatLabel, SideToken } from './PlayerBar.js';
import { useDialogFocus } from './ui/useDialogFocus.js';

const REASON: Record<string, string> = {
  BASELINE_REACHED: 'by reaching the home row',
  DEADLOCK: 'by deadlock',
  TIMEOUT: 'on time',
  RESIGN: 'by resignation',
};

export type ResultTone = 'win' | 'loss' | 'neutral';

/** Headline for a finished round or match, from the viewer's point of view (`you` = null for hotseat / spectators). */
export function resultCopy(state: GameState, you: PlayerSide | null, names: { black: string; gold: string }): { title: string; subtitle: string; tone: ResultTone } {
  const matchOver = state.status === GameStatus.MATCH_OVER;
  const series = state.matchFormat !== MatchFormat.SINGLE_ROUND;
  const winner = (matchOver ? state.matchWinner : state.roundWinner) ?? state.roundWinner!;
  const winnerName = winner === PlayerSide.BLACK ? names.black : names.gold;
  const reason = state.roundOverReason ? REASON[state.roundOverReason] ?? '' : '';
  const tone: ResultTone = you === null ? 'neutral' : winner === you ? 'win' : 'loss';
  if (series && !matchOver) {
    const roundTitle = you === null ? `${winnerName} takes round ${state.currentRound}` : winner === you ? `You take round ${state.currentRound}` : `Round ${state.currentRound} to ${winnerName}`;
    return { title: roundTitle, subtitle: reason, tone };
  }
  const title = you === null ? `${winnerName} wins` : winner === you ? 'You won!' : `${winnerName} won`;
  const subtitle = series ? `Takes the series ${reason ? `· last round ${reason}` : ''}`.trim() : reason;
  return { title, subtitle, tone };
}

const BAND: Record<ResultTone, string> = {
  win: 'linear-gradient(180deg, #f6c453, #e0a21c)',
  loss: 'linear-gradient(180deg, #4a433c, #3a342e)',
  neutral: 'linear-gradient(180deg, #4a433c, #3a342e)',
};

function Seat({ side, label, score, winner }: { side: PlayerSide; label: SeatLabel; score?: number; winner: boolean }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
      <span className={`relative rounded-lg p-0.5 ${winner ? 'ring-[3px] ring-gold' : ''}`}>
        {label.seal ? <Hanko seal={label.seal} size={52} /> : <SideToken side={side} size={52} />}
      </span>
      <span className="max-w-full truncate text-sm font-bold text-paper">{label.name}</span>
      {score !== undefined && <span className="text-2xl font-extrabold tabular-nums text-paper">{score}</span>}
    </div>
  );
}

/** chess.com-style result card laid over the board. Closing it leaves the final position visible;
 * the side panel keeps the same actions. */
export function ResultCard({
  state,
  you,
  black,
  gold,
  note,
  actions,
  onClose,
}: {
  state: GameState;
  you: PlayerSide | null;
  black: SeatLabel;
  gold: SeatLabel;
  note?: string;
  actions: ReactNode;
  onClose: () => void;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  useDialogFocus(panelRef);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const { title, subtitle, tone } = resultCopy(state, you, { black: black.name, gold: gold.name });
  const series = state.matchFormat !== MatchFormat.SINGLE_ROUND;
  const winner = state.status === GameStatus.MATCH_OVER ? state.matchWinner : state.roundWinner;
  const matchOver = state.status === GameStatus.MATCH_OVER;

  return (
    <div className="fixed inset-0 z-50 flex animate-fade-in items-center justify-center bg-black/60 p-4 lg:absolute lg:z-40 lg:rounded-[10px] lg:bg-black/40 lg:p-3" role="dialog" aria-modal="true" aria-label={matchOver ? 'Game over' : 'Round over'} data-testid="round-modal">
      <div ref={panelRef} tabIndex={-1} className="panel-raised w-full max-w-[19rem] animate-pop-in overflow-hidden outline-none">
        <div className="relative px-5 pb-4 pt-5 text-center" style={{ background: BAND[tone] }}>
          <button onClick={onClose} className={`absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-md transition ${tone === 'win' ? 'text-gold-ink/70 hover:bg-black/10' : 'text-paper-muted hover:bg-white/10'}`} aria-label="Close and look at the board" data-testid="dismiss-round-modal">
            <Icon name="close" size={18} />
          </button>
          <h2 className={`font-brand text-[1.7rem] font-extrabold leading-tight ${tone === 'win' ? 'text-gold-ink' : 'text-paper'}`} data-testid="result-title">
            {title}
          </h2>
          {subtitle && <p className={`mt-0.5 text-sm font-semibold ${tone === 'win' ? 'text-gold-ink/75' : 'text-paper-muted'}`}>{subtitle}</p>}
        </div>
        <div className="space-y-4 p-4">
          <div className="flex items-start justify-center gap-2">
            <Seat side={PlayerSide.BLACK} label={black} winner={winner === PlayerSide.BLACK} score={series ? state.scores[PlayerSide.BLACK].points : undefined} />
            <span className="mt-5 text-sm font-bold text-paper-faint">vs</span>
            <Seat side={PlayerSide.GOLD} label={gold} winner={winner === PlayerSide.GOLD} score={series ? state.scores[PlayerSide.GOLD].points : undefined} />
          </div>
          {note && (
            <p className="rounded-lg bg-sumi-850 px-3 py-2 text-center text-sm italic text-paper-muted" data-testid="match-note">
              {note}
            </p>
          )}
          <div className="flex flex-col gap-2.5">{actions}</div>
        </div>
      </div>
    </div>
  );
}
