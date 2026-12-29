import { GameState, GameStatus, MATCH_FORMAT_POINTS, MatchFormat, PlayerSide } from '@kamisado/engine';
import type { Seal } from '../lib/opponents.js';
import { COLOR_HEX, COLOR_LABEL, getContrastTextColor } from '../lib/theme.js';
import { TowerArt } from './TowerPiece.js';
import { Emblem } from './ui/Emblem.js';
import { Hanko } from './ui/Hanko.js';

export interface SeatLabel {
  name: string;
  /** Small muted line next to the name, e.g. "Player 1", "You", "Ronin". */
  tag?: string;
  /** A hanko avatar (computer opponents, online players). Without one the side's tower token is the avatar. */
  seal?: Seal;
}

function formatClock(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

/** A small plain tower in the side's material (echoes the pieces). */
export function SideToken({ side, size = 30 }: { side: PlayerSide; size?: number }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true" className="shrink-0">
      <TowerArt side={side} color={null} />
    </svg>
  );
}

function ScorePips({ side, state }: { side: PlayerSide; state: GameState }) {
  const target = MATCH_FORMAT_POINTS[state.matchFormat];
  const points = state.scores[side].points;
  return (
    <div className="flex items-center gap-2" aria-label={`${points} of ${target} points`}>
      {target <= 7 && (
        <span className="hidden gap-1 min-[400px]:flex" aria-hidden="true">
          {Array.from({ length: target }, (_, i) => (
            <span key={i} className={`h-2.5 w-2.5 rotate-45 rounded-[2px] transition ${i < points ? 'bg-gold' : 'bg-sumi-600'}`} />
          ))}
        </span>
      )}
      <span className="text-base font-extrabold tabular-nums text-paper" data-testid={`score-${side}`}>
        {points}
        {target > 7 && <span className="font-semibold text-paper-faint">/{target}</span>}
      </span>
    </div>
  );
}

/** chess.com-style strip above/below the board: avatar, name, the colour lock when it's their turn, score, clock. */
export function PlayerBar({
  side,
  label,
  state,
  showClock,
  thinking = false,
}: {
  side: PlayerSide;
  label: SeatLabel;
  state: GameState;
  showClock: boolean;
  thinking?: boolean;
}) {
  const active = state.activePlayer === side && state.status === GameStatus.IN_PROGRESS;
  const clockMs = state.clocks[side];
  const low = showClock && clockMs < 30_000;
  const series = state.matchFormat !== MatchFormat.SINGLE_ROUND;
  const required = state.requiredColor;

  return (
    <div className="flex h-12 w-full items-center justify-between gap-2" data-testid={`player-${side}`} data-active={active ? 'true' : 'false'}>
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="relative">
          {label.seal ? <Hanko seal={label.seal} size={40} /> : <SideToken side={side} size={40} />}
          {label.seal && (
            <span className="absolute -bottom-1 -right-1">
              <SideToken side={side} size={16} />
            </span>
          )}
        </span>
        <div className="min-w-0 leading-tight">
          <div className="flex items-baseline gap-1.5">
            <span className="truncate text-[15px] font-extrabold text-paper">{label.name}</span>
            {label.tag && <span className="truncate text-[13px] font-medium text-paper-faint">{label.tag}</span>}
          </div>
          <div className="mt-0.5 flex h-5 items-center">
            {active &&
              (thinking ? (
                <span className="flex items-center gap-1 text-xs font-semibold text-paper-muted" data-testid="bot-thinking">
                  Thinking
                  {[0, 1, 2].map((i) => (
                    <span key={i} className="h-1 w-1 animate-pulse rounded-full bg-paper-muted" style={{ animationDelay: `${i * 160}ms` }} />
                  ))}
                </span>
              ) : required ? (
                <span
                  className="inline-flex items-center gap-1 rounded px-1.5 py-px text-xs font-extrabold"
                  style={{ backgroundColor: COLOR_HEX[required], color: getContrastTextColor(required) }}
                  data-testid="required-color"
                  data-color={required}
                  data-turn-side={side}
                >
                  <Emblem color={required} className="h-3.5 w-3.5" /> Move {COLOR_LABEL[required]}
                </span>
              ) : (
                <span className="rounded bg-sumi-600 px-1.5 py-px text-xs font-bold text-paper" data-testid="required-color" data-color="any" data-turn-side={side}>
                  Any tower
                </span>
              ))}
          </div>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-3">
        {series && <ScorePips side={side} state={state} />}
        {showClock && (
          <span
            className={`min-w-[5.5rem] rounded-md px-2.5 py-1 text-right text-xl font-extrabold tabular-nums transition-colors ${
              low && active ? 'bg-red-600 text-white' : active ? 'bg-paper text-sumi-900' : 'bg-sumi-900/80 text-paper-faint'
            }`}
            data-testid={`clock-${side}`}
          >
            {formatClock(clockMs)}
          </span>
        )}
      </div>
    </div>
  );
}
