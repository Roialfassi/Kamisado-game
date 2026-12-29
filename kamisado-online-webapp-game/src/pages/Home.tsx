import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ALL_COLORS, GameState, GameStatus, MatchFormat, Move, PlayerSide, applyMove, createGame, getLegalMoves, handlePassOrDeadlock } from '@kamisado/engine';
import { requestBotMove } from '../ai/botClient.js';
import { Board } from '../components/Board.js';
import { PlayerBar } from '../components/PlayerBar.js';
import { Hanko } from '../components/ui/Hanko.js';
import { Icon, IconName } from '../components/ui/Icon.js';
import { STAGES, currentStageIndex, loadBeaten } from '../lib/campaign.js';
import { BOT_SEAL, stageSeal } from '../lib/opponents.js';
import { BURLEY_SHOP, EDITIONS } from '../lib/links.js';
import { getStreak, isSolvedToday } from '../lib/puzzleProgress.js';
import { puzzleForToday } from '../puzzles/data.js';

const DEMO_DELAY_MS = 1100;

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

function randomMove(state: GameState): Move | null {
  const colors = state.requiredColor ? [state.requiredColor] : ALL_COLORS;
  const moves = colors.flatMap((c) => getLegalMoves(state, c));
  return moves.length ? moves[Math.floor(Math.random() * moves.length)]! : null;
}

/** Two computers playing each other, one move a second, forever (paused while the tab is hidden). */
function useDemoGame(): { state: GameState; lastMove: Move | null } {
  const [state, setState] = useState<GameState>(() => createGame(MatchFormat.SINGLE_ROUND));
  const [lastMove, setLastMove] = useState<Move | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    if (prefersReducedMotion()) return;
    let cancelled = false;
    let timer = 0;
    const step = async () => {
      if (cancelled) return;
      if (document.hidden) {
        timer = window.setTimeout(step, DEMO_DELAY_MS);
        return;
      }
      const current = stateRef.current;
      if (current.status !== GameStatus.IN_PROGRESS) {
        setState(createGame(MatchFormat.SINGLE_ROUND));
        setLastMove(null);
        timer = window.setTimeout(step, DEMO_DELAY_MS);
        return;
      }
      // the opening is random so every visit plays a different game
      const level = current.activePlayer === PlayerSide.BLACK ? 'STUDENT' : 'RONIN';
      const move = current.lastMove === null ? randomMove(current) : await requestBotMove(current, level).catch(() => randomMove(current));
      if (cancelled || !move) return;
      const applied = applyMove(current, move);
      if (!applied.success || !applied.state) return;
      let next = applied.state;
      if (next.status === GameStatus.IN_PROGRESS) next = handlePassOrDeadlock(next).state ?? next;
      setState(next);
      setLastMove(move);
      timer = window.setTimeout(step, next.status === GameStatus.IN_PROGRESS ? DEMO_DELAY_MS : 3200);
    };
    timer = window.setTimeout(step, 700);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, []);

  return { state, lastMove };
}

function BigLink({ to, icon, title, note, primary = false, testId }: { to: string; icon: IconName; title: string; note: string; primary?: boolean; testId?: string }) {
  return (
    <Link to={to} className={`btn ${primary ? 'btn-primary' : 'btn-secondary'} btn-xl w-full justify-start gap-4 px-5 text-left`} data-testid={testId}>
      <Icon name={icon} size={28} className={primary ? '' : 'text-gold'} />
      <span className="min-w-0">
        <span className="block leading-tight">{title}</span>
        <span className={`block truncate text-[13px] font-semibold ${primary ? 'text-gold-ink/70' : 'text-paper-faint'}`}>{note}</span>
      </span>
    </Link>
  );
}

export default function Home() {
  const demo = useDemoGame();
  const puzzle = useMemo(() => puzzleForToday(), []);
  const streak = useMemo(() => getStreak(), []);
  const solved = useMemo(() => isSolvedToday(puzzle.id), [puzzle.id]);
  const beaten = useMemo(() => loadBeaten(), []);
  const nextIndex = currentStageIndex(beaten);
  const nextStage = STAGES[Math.min(nextIndex, STAGES.length - 1)]!;
  const demoSize = 'max(15rem, min(calc(100vw - 2.25rem), calc(100dvh - 13rem - var(--banner-h)), 36rem))';

  return (
    <div className="mx-auto max-w-6xl px-3 pb-10 pt-4 lg:px-8 lg:pt-8">
      <section className="flex flex-col items-center gap-6 lg:flex-row lg:items-center lg:justify-center lg:gap-12">
        <div className="order-2 flex w-fit flex-col gap-1.5 lg:order-1" style={{ ['--board-size' as string]: demoSize }}>
          <PlayerBar side={PlayerSide.GOLD} label={{ name: 'Ronin', tag: 'Computer', seal: BOT_SEAL.RONIN }} state={demo.state} showClock={false} />
          <div className="pointer-events-none" aria-hidden="true">
            <Board state={demo.state} perspective={PlayerSide.BLACK} selected={null} legalDestinations={[]} symbolsEnabled interactive={false} onSquareClick={() => {}} lastMove={demo.lastMove} />
          </div>
          <PlayerBar side={PlayerSide.BLACK} label={{ name: 'Student', tag: 'Computer', seal: BOT_SEAL.STUDENT }} state={demo.state} showClock={false} />
        </div>

        <div className="order-1 w-full max-w-md lg:order-2">
          <h1 className="font-brand text-[2.6rem] font-extrabold leading-[1.05] text-paper sm:text-6xl">Play Kamisado</h1>
          <p className="mt-3 text-[17px] leading-relaxed text-paper-muted">
            Eight towers each, no luck. The colour of the square you land on decides which tower your opponent has to move next.
          </p>
          <div className="mt-6 hidden flex-col gap-3.5 lg:flex">
            <BigLink to="/play" icon="cpu" title="Play the computer" note="Five levels, with hints and undo" primary testId="cta-play" />
            <BigLink to="/play?mode=hotseat" icon="users" title="Play locally" note="Two players, one screen" />
            <BigLink to="/play?mode=online" icon="globe" title="Play a friend online" note="Send a link, no account needed" />
            <BigLink to="/series" icon="layers" title="Sumo series" note="Several rounds, with Sumo towers" />
          </div>
        </div>

        <div className="order-3 flex w-full max-w-md flex-col gap-3 lg:hidden">
          <BigLink to="/play" icon="cpu" title="Play the computer" note="Five levels, with hints and undo" primary />
          <BigLink to="/play?mode=hotseat" icon="users" title="Play locally" note="Two players, one screen" />
          <BigLink to="/play?mode=online" icon="globe" title="Play a friend online" note="Send a link, no account needed" />
          <BigLink to="/series" icon="layers" title="Sumo series" note="Several rounds, with Sumo towers" />
        </div>
      </section>

      <section className="mt-10 grid gap-3 sm:grid-cols-3 lg:mt-14" aria-label="More ways to play">
        <Link to="/puzzle" className="panel group flex items-center gap-4 p-4 transition hover:bg-sumi-600">
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-lg bg-sumi-850 text-gold">
            <Icon name="puzzle" size={28} />
          </span>
          <span className="min-w-0">
            <span className="block text-xs font-bold text-paper-faint">Daily puzzle</span>
            <span className="block truncate text-lg font-extrabold text-paper">{puzzle.title}</span>
            <span className="block text-[13px] font-semibold text-paper-muted">{solved ? 'Solved today' : streak > 0 ? `${streak}-day streak` : `Win in ${puzzle.mateIn}`}</span>
          </span>
        </Link>
        <Link to="/campaign" className="panel group flex items-center gap-4 p-4 transition hover:bg-sumi-600">
          <Hanko seal={stageSeal(nextStage.id, nextStage.level)} size={56} tilt />
          <span className="min-w-0">
            <span className="block text-xs font-bold text-paper-faint">The Dragon&apos;s Ascent</span>
            <span className="block truncate text-lg font-extrabold text-paper">{nextIndex >= STAGES.length ? 'Campaign complete' : `Next: ${nextStage.name}`}</span>
            <span className="block text-[13px] font-semibold text-paper-muted">
              {beaten.length} of {STAGES.length} opponents beaten
            </span>
          </span>
        </Link>
        <Link to="/academy" className="panel group flex items-center gap-4 p-4 transition hover:bg-sumi-600">
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-lg bg-sumi-850 text-gold">
            <Icon name="book" size={28} />
          </span>
          <span className="min-w-0">
            <span className="block text-xs font-bold text-paper-faint">New to the game?</span>
            <span className="block truncate text-lg font-extrabold text-paper">Learn to play</span>
            <span className="block text-[13px] font-semibold text-paper-muted">Five short lessons on a real board</span>
          </span>
        </Link>
      </section>

      <section className="panel mt-3 grid gap-6 p-5 sm:p-7 lg:grid-cols-2 lg:gap-12" aria-labelledby="credits" data-testid="credits">
        <div>
          <h2 id="credits" className="font-brand text-3xl font-extrabold text-paper">
            Kamisado is Peter Burley&apos;s game
          </h2>
          <p className="mt-3 leading-relaxed text-paper-muted">
            Peter Burley designed Kamisado, and sells it through Burley Games. This site is a free tribute made by a fan. It is not made, endorsed by or linked to Peter Burley or Burley Games, and the towers, emblems and
            icon here were drawn for this project.
          </p>
          <p className="mt-3 leading-relaxed text-paper-muted">If you enjoy playing here, buy the real one: it supports the person who invented it.</p>
          <a href={BURLEY_SHOP} target="_blank" rel="noopener noreferrer" className="btn btn-primary mt-5" data-testid="buy-shop">
            Visit the Burley Games shop
          </a>
        </div>
        <div>
          <ul className="flex flex-col gap-1">
            {EDITIONS.map((e) => (
              <li key={e.url}>
                <a href={e.url} target="_blank" rel="noopener noreferrer" className="row-btn justify-between">
                  <span>
                    <span className="block font-extrabold text-paper">{e.name}</span>
                    <span className="block text-[13px] text-paper-muted">{e.note}</span>
                  </span>
                  <span className="shrink-0 text-sm font-bold text-gold">View</span>
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-2 px-3 text-[13px] text-paper-muted">These open burleygames.com. Check there for price and stock.</p>
        </div>
      </section>
    </div>
  );
}
