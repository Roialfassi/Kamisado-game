import { useEffect, useMemo, useState } from 'react';
import { PlayerSide } from '@kamisado/engine';
import { Board } from '../components/Board.js';
import { GameLayout, PanelHeader } from '../components/GameLayout.js';
import { PlayerBar } from '../components/PlayerBar.js';
import { Icon } from '../components/ui/Icon.js';
import { getStreak, isSolvedToday, recordSolve } from '../lib/puzzleProgress.js';
import { useSymbolsEnabled } from '../lib/usePreferences.js';
import { puzzleForToday } from '../puzzles/data.js';
import { usePuzzle } from '../puzzles/usePuzzle.js';

export default function DailyPuzzle() {
  const puzzle = useMemo(() => puzzleForToday(), []);
  const puzzleGame = usePuzzle(puzzle);
  const [symbolsEnabled] = useSymbolsEnabled();
  const [streak, setStreak] = useState(() => getStreak());
  const [alreadySolved, setAlreadySolved] = useState(() => isSolvedToday(puzzle.id));

  // A real effect (not a render-phase call): runs once when `status` actually
  // transitions to SOLVED, so the localStorage write happens exactly once per solve.
  useEffect(() => {
    if (puzzleGame.status !== 'SOLVED') return;
    setStreak(recordSolve(puzzle.id));
    setAlreadySolved(true);
  }, [puzzleGame.status, puzzle.id]);

  const { state, status, movesRemaining } = puzzleGame;

  return (
    <GameLayout
      top={<PlayerBar side={PlayerSide.GOLD} label={{ name: 'Gold', tag: 'Forced replies' }} state={state} showClock={false} />}
      board={
        <Board
          state={state}
          perspective={PlayerSide.BLACK}
          selected={puzzleGame.selected}
          legalDestinations={puzzleGame.legalDestinations}
          symbolsEnabled={symbolsEnabled}
          interactive={status === 'PLAYING'}
          onSquareClick={puzzleGame.selectSquare}
          lastMove={state.lastMove}
        />
      }
      bottom={<PlayerBar side={PlayerSide.BLACK} label={{ name: 'You', tag: 'Black' }} state={state} showClock={false} />}
      panel={
        <>
          <PanelHeader
            right={
              <span className="chip bg-gold/15 text-gold" data-testid="streak" title="Days in a row solved">
                <Icon name="trophy" size={13} /> {streak > 0 ? `${streak}-day streak` : 'Start a streak'}
              </span>
            }
          >
            <div className="flex items-center gap-2.5">
              <Icon name="puzzle" size={20} className="text-gold" />
              <h1 className="text-[17px] font-extrabold text-paper">Daily puzzle</h1>
            </div>
          </PanelHeader>
          <div className="flex-1 space-y-4 p-4">
            <div>
              <h2 className="font-brand text-2xl font-extrabold text-paper">{puzzle.title}</h2>
              <p className="mt-2 text-[15px] leading-relaxed text-paper-muted">{puzzle.description}</p>
            </div>
            <div className="flex gap-2">
              <div className="flex-1 rounded-lg bg-sumi-850 px-3 py-2.5">
                <p className="text-xs font-semibold text-paper-faint">Win in</p>
                <p className="text-xl font-extrabold text-paper">{puzzle.mateIn} moves</p>
              </div>
              <div className="flex-1 rounded-lg bg-sumi-850 px-3 py-2.5">
                <p className="text-xs font-semibold text-paper-faint">Moves left</p>
                <p className="text-xl font-extrabold tabular-nums text-paper" data-testid="moves-left">
                  {movesRemaining}
                </p>
              </div>
            </div>

            {status === 'PLAYING' && <p className="text-sm text-paper-faint">{alreadySolved ? 'Already solved today. Play it again any time.' : 'Find the line that reaches Gold’s home row.'}</p>}
            {status === 'SOLVED' && (
              <div className="flex items-center gap-3 rounded-lg bg-jade/15 px-4 py-3 ring-1 ring-jade/40" data-testid="puzzle-solved">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-jade text-sumi-900">
                  <Icon name="check" size={20} strokeWidth={3} />
                </span>
                <div>
                  <p className="font-extrabold text-paper">Solved</p>
                  <p className="text-sm text-paper-muted">Black reaches the home row. Come back tomorrow for a new one.</p>
                </div>
              </div>
            )}
            {status === 'FAILED' && (
              <div className="rounded-lg bg-red-500/10 px-4 py-3 ring-1 ring-red-400/30">
                <p className="font-extrabold text-red-200">Not this line</p>
                <p className="text-sm text-paper-muted">Gold can hold that. Reset and look for a different first move.</p>
              </div>
            )}
          </div>
          {status !== 'PLAYING' && (
            <div className="border-t border-sumi-500/60 bg-sumi-850/60 p-3">
              <button onClick={puzzleGame.reset} className="btn btn-primary w-full py-3" data-testid="puzzle-retry">
                <Icon name="refresh" size={18} /> {status === 'SOLVED' ? 'Play it again' : 'Try again'}
              </button>
            </div>
          )}
        </>
      }
    />
  );
}
