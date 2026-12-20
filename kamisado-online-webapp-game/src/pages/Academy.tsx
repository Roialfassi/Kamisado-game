import { useState } from 'react';
import { PlayerSide } from '@kamisado/engine';
import { Board } from '../components/Board.js';
import { GameLayout, PanelHeader } from '../components/GameLayout.js';
import { Icon } from '../components/ui/Icon.js';
import { colorLockScenario, deadlockScenario, dragonsStepScenario, stymieScenario, sumoScenario } from '../tutorial/scenarios.js';

interface Lesson {
  title: string;
  body: string[];
  /** Only matters in a Sumo series. */
  seriesOnly?: boolean;
  board: () => { state: ReturnType<typeof dragonsStepScenario>['state']; legal?: ReturnType<typeof dragonsStepScenario>['legal'] };
}

const LESSONS: Lesson[] = [
  {
    title: 'How towers move',
    body: [
      'Every tower moves any distance in a straight line: straight ahead, or diagonally ahead to the left or right.',
      'Towers never move backwards or sideways, and they cannot jump over other towers.',
      'The Red tower’s three open lines are marked on the board. Each line stops at the first occupied square.',
    ],
    board: dragonsStepScenario,
  },
  {
    title: 'The colour lock',
    body: [
      'After the first move you don’t choose which tower to move. The colour of the square your opponent just landed on decides for you.',
      'Black just moved onto a green square, so Gold must move its Green tower now. Its legal moves are marked.',
      'Reach your opponent’s home row with any tower to win.',
    ],
    board: colorLockScenario,
  },
  {
    title: 'Blocked towers pass',
    body: [
      'Gold’s Blue tower is boxed in on all three forward lines, so it has no legal move.',
      'When that happens the turn is skipped: the tower stays where it is and Black moves again.',
      'Black’s next tower is set by the colour of the square the stuck Blue tower stands on.',
    ],
    board: stymieScenario,
  },
  {
    title: 'Deadlock',
    body: [
      'Sometimes blocked towers point at each other in a loop and nobody can move.',
      'When that happens the round ends at once.',
      'The player who made the last real move before the loop caused it, and loses.',
    ],
    board: deadlockScenario,
  },
  {
    title: 'Sumo towers',
    seriesOnly: true,
    body: [
      'In a Sumo series, the tower that wins a round becomes a Sumo. It can push, but moves fewer squares: 5 for a Single Sumo, 3 for a Double, 1 for a Triple.',
      'Black’s Single Sumo can shove the Gold tower straight ahead of it back one square, as long as the square behind is empty.',
      'Sumos never push diagonally, never push a tower off its own home row, and never push a Sumo of equal or higher rank.',
    ],
    board: sumoScenario,
  },
];

export default function Academy() {
  const [index, setIndex] = useState(0);
  const lesson = LESSONS[index]!;
  const { state, legal } = lesson.board();

  return (
    <GameLayout
      board={
        <div className="pointer-events-none">
          <Board state={state} perspective={PlayerSide.BLACK} selected={null} legalDestinations={legal ?? []} symbolsEnabled={false} interactive={false} onSquareClick={() => {}} lastMove={null} />
        </div>
      }
      panel={
        <>
          <PanelHeader>
            <div className="flex items-center gap-2.5">
              <Icon name="book" size={20} className="text-gold" />
              <h1 className="text-[17px] font-extrabold text-paper">Learn to play</h1>
            </div>
          </PanelHeader>
          <ol className="border-b border-sumi-500/60 p-2" role="tablist" aria-label="Lessons">
            {LESSONS.map((l, i) => (
              <li key={l.title}>
                <button role="tab" aria-selected={i === index} onClick={() => setIndex(i)} className={`row-btn py-2 ${i === index ? 'bg-sumi-600' : ''}`}>
                  <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-extrabold ${i === index ? 'bg-gold text-gold-ink' : i < index ? 'bg-jade/80 text-sumi-900' : 'bg-sumi-500 text-paper-muted'}`}>
                    {i < index ? <Icon name="check" size={13} strokeWidth={3.5} /> : i + 1}
                  </span>
                  <span className={`flex-1 text-sm font-bold ${i === index ? 'text-paper' : 'text-paper-muted'}`}>{l.title}</span>
                  {l.seriesOnly && <span className="chip">Series</span>}
                </button>
              </li>
            ))}
          </ol>
          <div className="scroll-thin min-h-0 flex-1 space-y-3 overflow-y-auto p-4" data-testid="lesson-card">
            <h2 className="font-brand text-2xl font-extrabold text-paper">{lesson.title}</h2>
            {lesson.body.map((p, i) => (
              <p key={i} className="text-[15px] leading-relaxed text-paper-muted">
                {p}
              </p>
            ))}
          </div>
          <div className="flex gap-2 border-t border-sumi-500/60 bg-sumi-850/60 p-3">
            <button onClick={() => setIndex((i) => Math.max(0, i - 1))} disabled={index === 0} className="btn btn-secondary">
              <Icon name="chevronLeft" size={18} /> Back
            </button>
            <button onClick={() => setIndex((i) => Math.min(LESSONS.length - 1, i + 1))} disabled={index === LESSONS.length - 1} className="btn btn-primary flex-1">
              Next lesson <Icon name="chevronRight" size={18} />
            </button>
          </div>
        </>
      }
    />
  );
}
