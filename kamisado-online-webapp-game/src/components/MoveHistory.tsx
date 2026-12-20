import { useEffect, useRef } from 'react';
import { Color, Move, MoveType, PlayerSide } from '@kamisado/engine';
import type { PlyReview } from '../ai/botClient.js';
import { squareName } from '../lib/notation.js';
import { COLOR_HEX, COLOR_LABEL } from '../lib/theme.js';
import type { HistoryEntry } from '../state/useKamisadoGame.js';
import { Icon } from './ui/Icon.js';

type Verdict = PlyReview['verdict'];

export const VERDICT_STYLE: Record<Verdict, { label: string; mark: string; color: string }> = {
  best: { label: 'Best move', mark: '★', color: '#5bb784' },
  good: { label: 'Good', mark: '', color: '#a39a8e' },
  inaccuracy: { label: 'Inaccuracy', mark: '?!', color: '#e8c84a' },
  mistake: { label: 'Mistake', mark: '?', color: '#ee8a3c' },
  blunder: { label: 'Blunder', mark: '??', color: '#ef5a4f' },
  'missed-win': { label: 'Missed win', mark: '✗', color: '#d77ae8' },
};

type Item =
  | { kind: 'move'; ply: number; move: Move }
  | { kind: 'pass'; side: PlayerSide; color: Color };

/** History plus the stymie passes the engine auto-resolved in between (not moves you can step to). */
function itemsOf(history: HistoryEntry[]): Item[] {
  const items: Item[] = [];
  history.forEach((entry, i) => {
    items.push({ kind: 'move', ply: i + 1, move: entry.move });
    const last = entry.stateAfter.lastMove;
    if (last && last.type === MoveType.PASS && last !== entry.move) items.push({ kind: 'pass', side: last.playerSide, color: last.towerColor });
  });
  return items;
}

function TowerDot({ color, side }: { color: Color; side: PlayerSide }) {
  return (
    <span
      className="inline-block h-3 w-3 shrink-0 rounded-full"
      style={{ backgroundColor: COLOR_HEX[color], boxShadow: `0 0 0 2px ${side === PlayerSide.BLACK ? '#0d0d0f' : '#f4ede0'}` }}
      title={`${side === PlayerSide.BLACK ? 'Black' : 'Gold'} ${COLOR_LABEL[color]}`}
    />
  );
}

function moveText(move: Move): string {
  if (move.type === MoveType.SUMO_PUSH) return `${squareName(move.from)} push`;
  return `${squareName(move.from)}–${squareName(move.to)}`;
}

function Cell({ item, current, verdict, onSelect }: { item: Item; current: number; verdict?: Verdict; onSelect: (ply: number) => void }) {
  if (item.kind === 'pass') {
    return (
      <span className="flex items-center gap-2 px-2 py-1 text-[13px] italic text-paper-faint">
        <TowerDot color={item.color} side={item.side} /> pass
      </span>
    );
  }
  const on = item.ply === current;
  const v = verdict && verdict !== 'good' ? VERDICT_STYLE[verdict] : null;
  return (
    <button
      type="button"
      onClick={() => onSelect(item.ply)}
      aria-current={on ? 'true' : undefined}
      className={`flex min-w-0 items-center gap-2 rounded px-2 py-1 text-left text-[14px] font-bold tabular-nums transition ${on ? 'bg-sumi-500 text-paper' : 'text-paper-muted hover:bg-sumi-600 hover:text-paper'}`}
      data-testid="move-cell"
    >
      <TowerDot color={item.move.towerColor} side={item.move.playerSide} />
      <span className="truncate">{moveText(item.move)}</span>
      {v && (
        <span className="ml-auto text-xs font-extrabold" style={{ color: v.color }} title={v.label}>
          {v.mark}
          <span className="sr-only">{v.label}</span>
        </span>
      )}
    </button>
  );
}

/** Two plies per row (chess.com style). Clicking a move shows that position. */
export function MoveHistory({
  history,
  current,
  onSelect,
  verdicts,
  scroll = true,
}: {
  history: HistoryEntry[];
  /** Scroll inside its own box (false when a parent scrolls it together with something else). */
  scroll?: boolean;
  /** The ply on the board (history.length when live). */
  current: number;
  onSelect: (ply: number) => void;
  verdicts?: Verdict[] | null;
}) {
  const listRef = useRef<HTMLDivElement>(null);
  const items = itemsOf(history);
  const rows: Item[][] = [];
  for (let i = 0; i < items.length; i += 2) rows.push(items.slice(i, i + 2));

  useEffect(() => {
    const el = listRef.current?.querySelector('[aria-current=true]');
    if (el) el.scrollIntoView({ block: 'nearest' });
    else if (scroll) listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [current, history.length, scroll]);

  return (
    <div ref={listRef} className={scroll ? 'scroll-thin min-h-0 flex-1 overflow-y-auto py-1' : 'py-1'} data-testid="move-history">
      {history.length === 0 && <p className="px-4 py-6 text-center text-sm text-paper-faint">No moves yet. The first move may be any tower.</p>}
      {rows.map((row, r) => (
        <div key={r} className={`grid grid-cols-[2.25rem_1fr_1fr] items-center gap-1 px-2 ${r % 2 ? 'bg-sumi-850/40' : ''}`}>
          <span className="pl-1 text-[13px] font-semibold tabular-nums text-paper-faint">{r + 1}.</span>
          {row.map((item, i) => (
            <Cell key={i} item={item} current={current} verdict={item.kind === 'move' ? verdicts?.[item.ply - 1] : undefined} onSelect={onSelect} />
          ))}
        </div>
      ))}
    </div>
  );
}

/** Phones: the same moves as one horizontal strip above the board. */
export function MoveStrip({ history, current, onSelect }: { history: HistoryEntry[]; current: number; onSelect: (ply: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current?.querySelector<HTMLElement>('[aria-current=true]');
    if (el && ref.current) ref.current.scrollTo({ left: el.offsetLeft - ref.current.clientWidth / 2, behavior: 'smooth' });
  }, [current, history.length]);
  const items = itemsOf(history);
  if (items.length === 0) return <div className="h-7" />;
  return (
    <div ref={ref} className="no-scrollbar flex h-7 items-center gap-1 overflow-x-auto whitespace-nowrap" data-testid="move-strip">
      {items.map((item, i) => (
        <span key={i} className="flex items-center gap-1">
          {i % 2 === 0 && <span className="pl-1 text-xs font-semibold text-paper-faint">{i / 2 + 1}.</span>}
          {item.kind === 'pass' ? (
            <span className="px-1 text-xs italic text-paper-faint">pass</span>
          ) : (
            <button
              type="button"
              onClick={() => onSelect(item.ply)}
              aria-current={item.ply === current ? 'true' : undefined}
              className={`flex items-center gap-1.5 rounded px-1.5 py-0.5 text-[13px] font-bold ${item.ply === current ? 'bg-sumi-500 text-paper' : 'text-paper-muted'}`}
            >
              <TowerDot color={item.move.towerColor} side={item.move.playerSide} />
              {moveText(item.move)}
            </button>
          )}
        </span>
      ))}
    </div>
  );
}

/** |< < > >| */
export function MoveNav({ ply, max, onGo, compact = false }: { ply: number; max: number; onGo: (ply: number) => void; compact?: boolean }) {
  const btn = compact ? 'icon-btn h-11 w-full' : 'icon-btn h-10 flex-1 rounded-md bg-sumi-600 text-paper hover:bg-sumi-500';
  return (
    <div className="flex gap-1.5" role="group" aria-label="Browse moves">
      {!compact && (
        <button className={btn} onClick={() => onGo(0)} disabled={ply === 0} aria-label="First move" data-testid="nav-first">
          <Icon name="chevronsLeft" size={20} />
        </button>
      )}
      <button className={btn} onClick={() => onGo(ply - 1)} disabled={ply === 0} aria-label="Previous move" data-testid="nav-prev">
        <Icon name="chevronLeft" size={22} />
      </button>
      <button className={btn} onClick={() => onGo(ply + 1)} disabled={ply >= max} aria-label="Next move" data-testid="nav-next">
        <Icon name="chevronRight" size={22} />
      </button>
      {!compact && (
        <button className={btn} onClick={() => onGo(max)} disabled={ply >= max} aria-label="Last move" data-testid="nav-last">
          <Icon name="chevronsRight" size={20} />
        </button>
      )}
    </div>
  );
}
