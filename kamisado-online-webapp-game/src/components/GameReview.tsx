import { useEffect, useMemo, useRef, useState } from 'react';
import { GameState, GameStatus, Move, PlayerSide } from '@kamisado/engine';
import { PlyReview, requestReview } from '../ai/botClient.js';
import { copyToClipboard } from '../lib/clipboard.js';
import type { HistoryEntry } from '../state/useKamisadoGame.js';
import { VERDICT_STYLE } from './MoveHistory.js';
import { SeatLabel, SideToken } from './PlayerBar.js';
import { Hanko } from './ui/Hanko.js';
import { Icon } from './ui/Icon.js';

export type ReviewStatus = 'idle' | 'running' | 'done' | 'error';

/** Engine review of a finished round: every ply re-searched and graded. Cancels itself on unmount. */
export function useReview(initialState: GameState, history: HistoryEntry[]) {
  const [status, setStatus] = useState<ReviewStatus>('idle');
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [reviews, setReviews] = useState<PlyReview[] | null>(null);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  // a new round (or rematch) invalidates the old review
  const historyKey = history.length > 0 ? history[0]!.stateAfter : initialState;
  useEffect(() => {
    setStatus('idle');
    setReviews(null);
  }, [historyKey]);

  const analyze = () => {
    if (status === 'running' || history.length === 0) return;
    setStatus('running');
    setProgress({ done: 0, total: history.length });
    const states = history.map((_, i) => (i === 0 ? initialState : history[i - 1]!.stateAfter));
    const moves = history.map((h) => h.move);
    requestReview(states, moves, (done, total) => {
      if (alive.current) setProgress({ done, total });
    })
      .then((result) => {
        if (!alive.current) return;
        setReviews(result);
        setStatus('done');
      })
      .catch(() => {
        if (alive.current) setStatus('error');
      });
  };

  const summary = useMemo(() => {
    if (!reviews) return null;
    const blank = () => ({ moves: 0, loss: 0, blunders: 0, mistakes: 0, inaccuracies: 0, missed: 0, best: 0 });
    const s = { [PlayerSide.BLACK]: blank(), [PlayerSide.GOLD]: blank() };
    for (const r of reviews) {
      const t = s[r.played.playerSide];
      t.moves++;
      t.loss += r.loss;
      if (r.verdict === 'blunder') t.blunders++;
      else if (r.verdict === 'mistake') t.mistakes++;
      else if (r.verdict === 'inaccuracy') t.inaccuracies++;
      else if (r.verdict === 'missed-win') t.missed++;
      else if (r.verdict === 'best') t.best++;
    }
    const acc = (t: ReturnType<typeof blank>) => (t.moves ? Math.round(100 * Math.exp((-3 * t.loss) / t.moves)) : 100);
    return { [PlayerSide.BLACK]: { ...s[PlayerSide.BLACK], accuracy: acc(s[PlayerSide.BLACK]) }, [PlayerSide.GOLD]: { ...s[PlayerSide.GOLD], accuracy: acc(s[PlayerSide.GOLD]) } };
  }, [reviews]);

  const graphPoints = useMemo(() => {
    if (!reviews || reviews.length === 0) return [];
    const last = history[history.length - 1]?.stateAfter;
    const final = last && last.status !== GameStatus.IN_PROGRESS ? (last.roundWinner === PlayerSide.BLACK ? 1 : -1) : (reviews[reviews.length - 1]?.blackAdvantage ?? 0);
    return [...reviews.map((r) => r.blackAdvantage), final];
  }, [reviews, history]);

  return { status, progress, reviews, summary, graphPoints, analyze };
}

export type ReviewApi = ReturnType<typeof useReview>;

/** Black's advantage over the round (top = Black, bottom = Gold), one point per position. */
function EvalGraph({ points, reviews, ply, onSelect }: { points: number[]; reviews: PlyReview[]; ply: number; onSelect: (ply: number) => void }) {
  const W = 300;
  const H = 76;
  const x = (i: number) => (points.length <= 1 ? W / 2 : (i / (points.length - 1)) * W);
  const y = (v: number) => H / 2 - v * (H / 2 - 4);
  const line = points.map((v, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  // Gold's share fills from the bottom (light), Black's from the top (dark), like an eval bar laid flat.
  const lower = `${line} L${x(points.length - 1).toFixed(1)},${H} L${x(0).toFixed(1)},${H} Z`;
  const flagged = (i: number) => {
    const r = reviews[i];
    return r && (r.verdict === 'blunder' || r.verdict === 'mistake' || r.verdict === 'missed-win') ? r.verdict : null;
  };
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full overflow-hidden rounded-md" role="img" aria-label="Evaluation graph: higher means better for Black" data-testid="eval-graph">
      <rect width={W} height={H} fill="#121010" />
      <path d={lower} fill="#e9e2d4" />
      <line x1="0" x2={W} y1={H / 2} y2={H / 2} stroke="rgba(128,128,128,0.5)" strokeDasharray="3 3" />
      {ply > 0 && <line x1={x(ply)} x2={x(ply)} y1="0" y2={H} stroke="#f0b43c" strokeWidth="1.5" />}
      {points.map((v, i) => {
        const f = i < reviews.length ? flagged(i) : null;
        return (
          <g key={i} onClick={() => onSelect(i)} className="cursor-pointer">
            <rect x={x(i) - 5} y="0" width="10" height={H} fill="transparent" />
            {f && <circle cx={x(i)} cy={y(v)} r={3.6} fill={VERDICT_STYLE[f].color} stroke="#121010" strokeWidth="1" />}
          </g>
        );
      })}
    </svg>
  );
}

function AccuracyTile({ side, label, accuracy }: { side: PlayerSide; label: SeatLabel; accuracy: number }) {
  return (
    <div className="flex flex-1 flex-col items-center gap-1.5 rounded-lg bg-sumi-850 px-2 py-3">
      {label.seal ? <Hanko seal={label.seal} size={34} /> : <SideToken side={side} size={34} />}
      <span className="max-w-full truncate text-xs font-semibold text-paper-muted">{label.name}</span>
      <span className={`rounded-md px-2.5 py-0.5 text-lg font-extrabold tabular-nums ${side === PlayerSide.BLACK ? 'bg-[#121010] text-paper' : 'bg-[#e9e2d4] text-sumi-900'}`} data-testid={`accuracy-${side === PlayerSide.BLACK ? 'black' : 'gold'}`}>
        {accuracy}
      </span>
    </div>
  );
}

/** Game review in the side panel: accuracy, the swing graph, and the verdict on the move on the board. */
export function ReviewPanel({
  review,
  history,
  ply,
  onSelect,
  onShowBetter,
  black,
  gold,
}: {
  review: ReviewApi;
  history: HistoryEntry[];
  ply: number;
  onSelect: (ply: number) => void;
  onShowBetter: (atPly: number, move: Move) => void;
  black: SeatLabel;
  gold: SeatLabel;
}) {
  const [copied, setCopied] = useState(false);
  const { status, progress, reviews, summary, graphPoints, analyze } = review;
  const focus = reviews && ply > 0 ? reviews[ply - 1] : null;

  useEffect(() => {
    if (status === 'idle' && history.length > 0) analyze();
    // start once when the panel opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const counts = (side: PlayerSide) => {
    const t = summary?.[side];
    if (!t) return null;
    return [
      { key: 'best', n: t.best },
      { key: 'inaccuracy', n: t.inaccuracies },
      { key: 'mistake', n: t.mistakes },
      { key: 'blunder', n: t.blunders },
      { key: 'missed-win', n: t.missed },
    ] as const;
  };

  return (
    <div className="space-y-3 p-3" data-testid="analysis-panel">
      {status === 'running' && (
        <div className="rounded-lg bg-sumi-850 p-3" data-testid="analysis-progress">
          <p className="mb-2 text-sm font-semibold text-paper-muted">
            Reviewing move {Math.min(progress.done + 1, progress.total)} of {progress.total}…
          </p>
          <div className="h-2 overflow-hidden rounded-full bg-sumi-600">
            <div className="h-full rounded-full bg-gold transition-all" style={{ width: `${progress.total ? (progress.done / progress.total) * 100 : 0}%` }} />
          </div>
        </div>
      )}
      {status === 'idle' && (
        <button onClick={analyze} disabled={history.length === 0} className="btn btn-primary w-full" data-testid="analyze-round">
          <Icon name="chart" size={18} /> Run game review
        </button>
      )}
      {status === 'error' && (
        <div className="flex items-center justify-between gap-3 rounded-lg bg-sumi-850 p-3">
          <p className="text-sm text-red-300">The review stopped before finishing.</p>
          <button onClick={analyze} className="btn btn-secondary py-1.5">
            Retry
          </button>
        </div>
      )}
      {status === 'done' && summary && reviews && (
        <>
          <div className="flex gap-2" data-testid="analysis-summary">
            <AccuracyTile side={PlayerSide.BLACK} label={black} accuracy={summary[PlayerSide.BLACK].accuracy} />
            <AccuracyTile side={PlayerSide.GOLD} label={gold} accuracy={summary[PlayerSide.GOLD].accuracy} />
          </div>
          <p className="text-center text-xs text-paper-faint">Accuracy out of 100</p>
          <EvalGraph points={graphPoints} reviews={reviews} ply={ply} onSelect={onSelect} />
          <table className="w-full text-sm">
            <tbody>
              {counts(PlayerSide.BLACK)!.map((row, i) => {
                const style = VERDICT_STYLE[row.key];
                const goldRow = counts(PlayerSide.GOLD)![i]!;
                return (
                  <tr key={row.key}>
                    <td className="w-10 py-0.5 text-center font-extrabold tabular-nums text-paper">{row.n}</td>
                    <td className="py-0.5 text-center font-semibold" style={{ color: style.color }}>
                      {style.mark} {style.label}
                    </td>
                    <td className="w-10 py-0.5 text-center font-extrabold tabular-nums text-paper">{goldRow.n}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {focus ? (
            <div className="rounded-lg bg-sumi-850 px-3 py-2.5 text-sm" data-testid="move-verdict">
              <p className="font-bold" style={{ color: VERDICT_STYLE[focus.verdict].color }}>
                {VERDICT_STYLE[focus.verdict].mark} {history[ply - 1]?.notation.replace(/^\d+\.\s*/, '')} · {VERDICT_STYLE[focus.verdict].label}
              </p>
              {focus.bestMove && (
                <button className="mt-1.5 inline-flex items-center gap-1.5 font-semibold text-gold hover:underline" onClick={() => onShowBetter(ply - 1, focus.bestMove!)} data-testid="show-better-move">
                  <Icon name="lightbulb" size={15} /> Show the better move
                </button>
              )}
            </div>
          ) : (
            <p className="text-center text-xs text-paper-faint">Step through the moves to see the verdict on each one.</p>
          )}
        </>
      )}
      <button
        onClick={async () => {
          if (await copyToClipboard(history.map((h) => h.notation).join('\n'))) {
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1500);
          }
        }}
        className="btn btn-ghost w-full text-sm"
      >
        <Icon name="list" size={16} /> {copied ? 'Copied' : 'Copy move list'}
      </button>
    </div>
  );
}
