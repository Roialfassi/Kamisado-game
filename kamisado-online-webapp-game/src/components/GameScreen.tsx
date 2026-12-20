import { ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { GameStatus, MatchFormat, Move, PlayerSide } from '@kamisado/engine';
import { BotLevel, LEVEL_INFO } from '../ai/botClient.js';
import { Board } from './Board.js';
import { GameLayout, PanelHeader } from './GameLayout.js';
import { ReviewPanel, useReview } from './GameReview.js';
import type { GameSetupValue } from './PlaySetup.js';
import { MoveHistory, MoveNav, MoveStrip } from './MoveHistory.js';
import { PlayerBar, SeatLabel } from './PlayerBar.js';
import { ResultCard } from './ResultCard.js';
import { Hanko } from './ui/Hanko.js';
import { Icon, IconName } from './ui/Icon.js';
import { announceState } from '../lib/announce.js';
import { FORMAT_LABELS, formatSummary } from '../lib/matchFormats.js';
import { BOT_SEAL } from '../lib/opponents.js';
import { RebuiltGame } from '../lib/savedGame.js';
import { useImmersive } from '../lib/shell.js';
import { useSymbolsEnabled } from '../lib/usePreferences.js';
import { Controller, useKamisadoGame } from '../state/useKamisadoGame.js';

export interface CampaignHooks {
  /** Called once when the match ends; `won` = the human won it. */
  onMatchEnd: (won: boolean) => void;
  /** Buttons shown when the match is over instead of Rematch / New game. `compact` = the panel footer. */
  matchActions: (won: boolean, compact: boolean) => ReactNode;
  /** A line of flavour under the match result. */
  matchNote: (won: boolean) => string;
}

function botLabel(level: BotLevel): SeatLabel {
  return { name: LEVEL_INFO[level].label, tag: 'Computer', seal: BOT_SEAL[level] };
}

/** One labelled icon button for the phone action bar. */
function BarButton({ icon, label, onClick, disabled, testId, active }: { icon: IconName; label: string; onClick: () => void; disabled?: boolean; testId?: string; active?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      data-testid={testId}
      className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-bold transition disabled:opacity-30 ${active ? 'text-gold' : 'text-paper-muted active:text-paper'}`}
    >
      <Icon name={icon} size={22} />
      {label}
    </button>
  );
}

export function GameScreen({
  setup,
  resume = null,
  onExitSetup,
  onSwapSides,
  campaign,
  opponent,
  exitLabel = 'New game',
}: {
  setup: GameSetupValue;
  resume?: RebuiltGame | null;
  onExitSetup: () => void;
  onSwapSides?: () => void;
  campaign?: CampaignHooks;
  /** Overrides the computer opponent's name/avatar (campaign characters). */
  opponent?: SeatLabel;
  exitLabel?: string;
}) {
  useImmersive(true);
  const game = useKamisadoGame({ ...setup, assists: !campaign, autosave: !campaign }, resume);
  const [symbolsEnabled] = useSymbolsEnabled();
  const { state, history, roundStartState } = game;

  const bothHuman = setup.black === 'HUMAN' && setup.gold === 'HUMAN';
  const humanSide = setup.black === 'HUMAN' ? PlayerSide.BLACK : PlayerSide.GOLD;
  const seat = (side: PlayerSide): SeatLabel => {
    const controller: Controller = side === PlayerSide.BLACK ? setup.black : setup.gold;
    const colour = side === PlayerSide.BLACK ? 'Black' : 'Gold';
    if (controller === 'HUMAN') return bothHuman ? { name: colour, tag: side === PlayerSide.BLACK ? 'Player 1' : 'Player 2' } : { name: 'You', tag: colour };
    return opponent ?? botLabel(controller);
  };
  const black = seat(PlayerSide.BLACK);
  const gold = seat(PlayerSide.GOLD);
  const labelFor = (side: PlayerSide) => (side === PlayerSide.BLACK ? black : gold);
  const botLevel = (bothHuman ? null : setup.black === 'HUMAN' ? setup.gold : setup.black) as BotLevel | null;
  const series = setup.format !== MatchFormat.SINGLE_ROUND;

  // ---- view state: browsing earlier positions, flipping, reviewing ----
  const [flipped, setFlipped] = useState(false);
  const [viewPly, setViewPly] = useState<number | null>(null);
  const [reviewing, setReviewing] = useState(false);
  const [alt, setAlt] = useState<{ ply: number; move: Move } | null>(null);
  const [resultKey, setResultKey] = useState<string | null>(null);
  const [confirmResign, setConfirmResign] = useState(false);
  const review = useReview(roundStartState, history);

  const finished = state.status !== GameStatus.IN_PROGRESS;
  const matchOver = state.status === GameStatus.MATCH_OVER;
  const live = viewPly === null;
  const ply = viewPly ?? history.length;
  const goTo = (next: number) => {
    const clamped = Math.max(0, Math.min(history.length, next));
    setViewPly(clamped === history.length ? null : clamped);
    setAlt(null);
  };

  // a new move (or undo / new round) snaps back to the live position
  useEffect(() => {
    setViewPly(null);
    setAlt(null);
    setConfirmResign(false);
  }, [history.length, state.currentRound]);
  useEffect(() => {
    if (!finished) setReviewing(false);
  }, [finished]);

  // ← → browse moves (the board's own arrow keys stop propagation, so they don't collide)
  const goRef = useRef(goTo);
  goRef.current = goTo;
  const plyRef = useRef(ply);
  plyRef.current = ply;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest('input, textarea, [role=dialog]') || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === 'ArrowLeft') goRef.current(plyRef.current - 1);
      else if (e.key === 'ArrowRight') goRef.current(plyRef.current + 1);
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const displayState = live ? state : ply === 0 ? roundStartState : history[ply - 1]!.stateAfter;
  const displayLastMove = live ? (history[history.length - 1]?.move ?? null) : ply === 0 ? null : history[ply - 1]!.move;

  const basePerspective = setup.black === 'HUMAN' ? PlayerSide.BLACK : PlayerSide.GOLD;
  const perspective = flipped ? (basePerspective === PlayerSide.BLACK ? PlayerSide.GOLD : PlayerSide.BLACK) : basePerspective;
  const top = perspective === PlayerSide.BLACK ? PlayerSide.GOLD : PlayerSide.BLACK;

  // ---- campaign result reporting ----
  const matchWon = matchOver && state.matchWinner === humanSide;
  const ended = useRef(false);
  useEffect(() => {
    if (!campaign) return;
    if (!matchOver) {
      ended.current = false;
      return;
    }
    if (ended.current) return;
    ended.current = true;
    campaign.onMatchEnd(state.matchWinner === humanSide);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matchOver, state.matchWinner]);

  // "is thinking" depends only on whose turn it is, so screen readers don't hear the move twice
  const botToMove = !bothHuman && state.status === GameStatus.IN_PROGRESS && state.activePlayer !== humanSide;
  const announcement = useMemo(
    () => announceState(state, history[history.length - 1]?.move ?? null, { black: black.name, gold: gold.name, you: bothHuman ? null : humanSide }, botToMove),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state.status, state.activePlayer, state.requiredColor, state.currentRound, history.length, botToMove],
  );

  const opponentName = labelFor(state.activePlayer === PlayerSide.BLACK ? PlayerSide.GOLD : PlayerSide.BLACK).name;
  const resignSide = bothHuman ? state.activePlayer : humanSide;
  const canResign = !finished;

  // ---- actions when the round / match is over ----
  const resultOpenKey = `${state.currentRound}-${state.status}`;
  const showResult = finished && !!state.roundWinner && resultKey !== resultOpenKey && !reviewing;
  const openReview = () => {
    setReviewing(true);
    setResultKey(resultOpenKey);
    setViewPly(history.length > 0 ? 0 : null);
  };
  const reviewButton = (big: boolean) =>
    history.length > 0 && (
      <button className={`btn btn-secondary ${big ? 'w-full py-3' : 'flex-1'}`} onClick={openReview} data-testid="view-replay">
        <Icon name="chart" size={18} /> Game review
      </button>
    );
  const finishedActions = (big: boolean): ReactNode => {
    const cls = big ? 'w-full py-3' : 'flex-1';
    if (!matchOver) {
      return (
        <button className={`btn btn-primary ${cls}`} onClick={game.startNextRound} data-testid="start-next-round">
          <Icon name="play" size={18} /> Start round {state.currentRound + 1}
        </button>
      );
    }
    if (campaign) return campaign.matchActions(matchWon, !big);
    return (
      <>
        <button className={`btn btn-primary ${cls}`} onClick={game.restart} data-testid="new-match">
          <Icon name="refresh" size={18} /> Rematch
        </button>
        {big && onSwapSides && !bothHuman && (
          <button className="btn btn-secondary w-full py-3" onClick={onSwapSides} data-testid="swap-sides">
            <Icon name="swap" size={18} /> Rematch as {humanSide === PlayerSide.BLACK ? 'Gold' : 'Black'}
          </button>
        )}
      </>
    );
  };

  const board = (
    <Board
      state={displayState}
      perspective={perspective}
      selected={live ? game.selected : null}
      legalDestinations={live ? game.legalDestinations : []}
      symbolsEnabled={symbolsEnabled}
      interactive={live && game.isHumanTurn && !game.pendingMove}
      onSquareClick={game.selectSquare}
      lastMove={displayLastMove}
      hint={live ? game.hint : alt && alt.ply === ply ? alt.move : null}
      quiet={!live}
    />
  );

  const overlay = showResult ? (
    <ResultCard
      state={state}
      you={bothHuman ? null : humanSide}
      black={black}
      gold={gold}
      note={campaign && matchOver ? campaign.matchNote(matchWon) : undefined}
      onClose={() => setResultKey(resultOpenKey)}
      actions={
        <>
          {finishedActions(true)}
          {reviewButton(true)}
          {matchOver && !campaign && (
            <button className="btn btn-ghost w-full" onClick={onExitSetup} data-testid="result-new-game">
              {exitLabel}
            </button>
          )}
        </>
      }
    />
  ) : !live ? (
    <button
      type="button"
      onClick={() => goTo(history.length)}
      className="absolute bottom-2 left-1/2 z-40 -translate-x-1/2 rounded-full bg-sumi-900/90 px-3.5 py-1.5 text-xs font-bold text-paper shadow-lg ring-1 ring-white/10 hover:bg-sumi-900"
      data-testid="back-to-live"
    >
      {finished ? 'Final position' : 'Back to the game'} <Icon name="chevronsRight" size={14} className="inline align-[-2px]" />
    </button>
  ) : null;

  const blunderBar = game.pendingMove && (
    <div className="flex animate-pop-in flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-lg bg-red-950/70 px-3 py-2 ring-1 ring-red-400/30" role="alertdialog" aria-label="Blunder guard" data-testid="blunder-confirm">
      <p className="min-w-0 text-sm font-semibold text-red-100">
        That lets <strong>{opponentName}</strong> win next turn.
      </p>
      <div className="flex gap-2">
        <button className="btn btn-secondary px-3 py-1.5 text-sm" onClick={game.cancelPendingMove} data-testid="blunder-cancel">
          Pick another
        </button>
        <button className="btn btn-danger px-3 py-1.5 text-sm" onClick={game.confirmPendingMove} data-testid="blunder-play-anyway">
          Play it
        </button>
      </div>
    </div>
  );

  const title = campaign && opponent ? `vs ${opponent.name}` : bothHuman ? 'Play locally' : `vs ${LEVEL_INFO[botLevel!].label}`;
  const headerSeal = !bothHuman ? (opponent?.seal ?? BOT_SEAL[botLevel!]) : null;

  const panel = (
    <>
      <PanelHeader
        right={
          <>
            <button className="icon-btn" onClick={() => setFlipped((f) => !f)} aria-label="Flip board" title="Flip board" data-testid="flip-board">
              <Icon name="flip" size={19} />
            </button>
          </>
        }
      >
        <div className="flex items-center gap-2.5">
          {headerSeal && <Hanko seal={headerSeal} size={30} />}
          <div className="min-w-0 leading-tight">
            <p className="truncate text-[15px] font-extrabold text-paper">{reviewing ? 'Game review' : title}</p>
            <p className="truncate text-xs font-semibold text-paper-faint" data-testid="round-label">
              {series ? `${FORMAT_LABELS[setup.format]} Sumo series · round ${state.currentRound} · ${formatSummary(setup.format).toLowerCase()}` : 'Single game'}
              {setup.timeControl ? ` · ${setup.timeControl.label}` : ''}
              {setup.blunderGuard && !bothHuman ? ' · blunder guard' : ''}
            </p>
          </div>
        </div>
      </PanelHeader>

      {reviewing ? (
        <div className="scroll-thin min-h-0 flex-1 overflow-y-auto" data-testid="review-scroll">
          <div className="px-3 pt-2">
            <button className="btn btn-ghost px-2 py-1 text-sm" onClick={() => setReviewing(false)} data-testid="replay-close">
              <Icon name="arrowLeft" size={16} /> Back to moves
            </button>
          </div>
          <ReviewPanel review={review} history={history} ply={ply} onSelect={goTo} onShowBetter={(at, move) => { goTo(at); setAlt({ ply: at, move }); }} black={black} gold={gold} />
          <div className="border-t border-sumi-500/60">
            <MoveHistory history={history} current={ply} onSelect={goTo} verdicts={review.reviews?.map((r) => r.verdict)} scroll={false} />
          </div>
        </div>
      ) : (
        <div className="flex max-h-56 min-h-0 flex-1 flex-col lg:max-h-none">
          <MoveHistory history={history} current={ply} onSelect={goTo} verdicts={review.reviews?.map((r) => r.verdict)} />
        </div>
      )}

      <div className="space-y-2.5 border-t border-sumi-500/60 bg-sumi-850/60 p-3">
        <MoveNav ply={ply} max={history.length} onGo={goTo} />
        {!finished ? (
          confirmResign ? (
            <div className="flex items-center gap-2" data-testid="resign-confirm">
              <span className="flex-1 text-sm font-semibold text-paper-muted">{series ? 'Give up this round?' : 'Resign the game?'}</span>
              <button className="btn btn-secondary py-1.5" onClick={() => setConfirmResign(false)}>
                Keep playing
              </button>
              <button className="btn btn-danger py-1.5" onClick={() => game.resign(resignSide)} data-testid="resign-yes">
                Resign
              </button>
            </div>
          ) : (
            <div className="flex gap-2">
              {!campaign && !setup.timeControl && (
                <button className="btn btn-secondary flex-1" onClick={game.undo} disabled={!game.canUndo} data-testid="undo">
                  <Icon name="undo" size={18} /> Undo
                </button>
              )}
              {!campaign && !bothHuman && !setup.timeControl && (
                <button className="btn btn-secondary flex-1" onClick={game.requestMoveHint} disabled={!game.canHint || game.hintBusy} data-testid="hint">
                  <Icon name="lightbulb" size={18} /> {game.hintBusy ? 'Thinking…' : 'Hint'}
                </button>
              )}
              {canResign && (
                <button className="btn btn-secondary flex-1" onClick={() => setConfirmResign(true)} data-testid="resign">
                  <Icon name="flag" size={17} /> Resign
                </button>
              )}
            </div>
          )
        ) : (
          <div className="flex flex-wrap gap-2">
            {finishedActions(false)}
            {!reviewing && reviewButton(false)}
          </div>
        )}
        <button onClick={onExitSetup} className="btn btn-ghost w-full text-sm" data-testid="exit-game">
          <Icon name="arrowLeft" size={16} /> {exitLabel}
        </button>
      </div>
    </>
  );

  const mobileBar = (
    <div className="flex">
      {!finished ? (
        <>
          {!campaign && !setup.timeControl && <BarButton icon="undo" label="Undo" onClick={game.undo} disabled={!game.canUndo} />}
          {!campaign && !bothHuman && !setup.timeControl && <BarButton icon="lightbulb" label={game.hintBusy ? '…' : 'Hint'} onClick={game.requestMoveHint} disabled={!game.canHint || game.hintBusy} />}
          <BarButton icon="flag" label="Resign" onClick={() => setConfirmResign(true)} active={confirmResign} />
        </>
      ) : (
        <>
          <BarButton icon="arrowLeft" label="Exit" onClick={onExitSetup} />
          {history.length > 0 && <BarButton icon="chart" label="Review" onClick={openReview} active={reviewing} />}
        </>
      )}
      <BarButton icon="flip" label="Flip" onClick={() => setFlipped((f) => !f)} />
      <BarButton icon="chevronLeft" label="Back" onClick={() => goTo(ply - 1)} disabled={ply === 0} />
      <BarButton icon="chevronRight" label="Forward" onClick={() => goTo(ply + 1)} disabled={ply >= history.length} />
    </div>
  );

  return (
    <>
      <div className="sr-only" role="status" aria-live="polite" data-testid="announcer">
        {announcement}
      </div>
      <GameLayout
        mobileTop={<MoveStrip history={history} current={ply} onSelect={goTo} />}
        top={<PlayerBar side={top} label={labelFor(top)} state={displayState} showClock={!!setup.timeControl} thinking={live && game.botThinking && state.activePlayer === top} />}
        board={board}
        overlay={overlay}
        bottom={<PlayerBar side={perspective} label={labelFor(perspective)} state={displayState} showClock={!!setup.timeControl} thinking={live && game.botThinking && state.activePlayer === perspective} />}
        below={
          blunderBar ||
          (confirmResign && !finished && (
            <div className="flex items-center gap-2 rounded-lg bg-sumi-700 px-3 py-2 lg:hidden">
              <span className="flex-1 text-sm font-semibold text-paper-muted">{series ? 'Give up this round?' : 'Resign the game?'}</span>
              <button className="btn btn-secondary py-1.5 text-sm" onClick={() => setConfirmResign(false)}>
                No
              </button>
              <button className="btn btn-danger py-1.5 text-sm" onClick={() => game.resign(resignSide)}>
                Resign
              </button>
            </div>
          ))
        }
        panel={panel}
        mobileBar={mobileBar}
      />
    </>
  );
}
