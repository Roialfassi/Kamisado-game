import { GameState, GameStatus, MATCH_FORMAT_POINTS, MatchFormat, PlayerSide } from '@kamisado/engine';
import type { Seal } from '../lib/opponents.js';
import { COLOR_HEX, COLOR_KANJI, COLOR_LABEL, getContrastTextColor } from '../lib/theme.js';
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

/** A small octagonal token in the side's lacquer colour (echoes the towers). */
export function SideToken({ side, size = 30 }: { side: PlayerSide; size?: number }) {
  const black = side === PlayerSide.BLACK;
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} aria-hidden="true" className="shrink-0">
      <defs>
        <linearGradient id={`tok-${side}`} x1="15%" y1="10%" x2="85%" y2="90%">
          {black ? (
            <>
              <stop offset="0%" stopColor="#4a4a52" />
              <stop offset="100%" stopColor="#0b0b0d" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="100%" stopColor="#d8c9b2" />
            </>
          )}
        </linearGradient>
      </defs>
      <polygon points="12,1 28,1 39,12 39,28 28,39 12,39 1,28 1,12" fill={`url(#tok-${side})`} stroke="#d4af37" strokeWidth="2" strokeLinejoin="round" />
      <polygon points="14,8 26,8 32,14 32,26 26,32 14,32 8,26 8,14" fill="none" stroke={black ? 'rgba(212,175,55,0.4)' : 'rgba(120,95,60,0.4)'} strokeWidth="1.2" />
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
                  <span className="font-brand">{COLOR_KANJI[required]}</span> Move {COLOR_LABEL[required]}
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
