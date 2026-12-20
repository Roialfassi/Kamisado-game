import { useEffect, useState } from 'react';
import { Navigate, useParams, useSearchParams } from 'react-router-dom';
import { GameStatus, MATCH_FORMAT_POINTS, MatchFormat, Move, PlayerSide } from '@kamisado/engine';
import type { PreferredSide } from '@kamisado/protocol';
import { Board } from '../components/Board.js';
import { EmoteToast, EmoteWheel } from '../components/EmoteWheel.js';
import { GameLayout, PanelHeader } from '../components/GameLayout.js';
import { ReviewPanel, useReview } from '../components/GameReview.js';
import { MoveHistory, MoveNav, MoveStrip } from '../components/MoveHistory.js';
import { PlayerBar, SeatLabel } from '../components/PlayerBar.js';
import { ResultCard } from '../components/ResultCard.js';
import { Icon } from '../components/ui/Icon.js';
import { Segmented } from '../components/ui/Segmented.js';
import { copyToClipboard } from '../lib/clipboard.js';
import { personSeal } from '../lib/opponents.js';
import { useImmersive } from '../lib/shell.js';
import { useSymbolsEnabled } from '../lib/usePreferences.js';
import { useRoomConnection } from '../multiplayer/useRoomConnection.js';

export default function Room() {
  const { roomId } = useParams();
  if (!roomId) return <Navigate to="/play?mode=online" replace />;
  return <JoinRoom roomId={roomId} />;
}

function parseFormat(raw: string | null): MatchFormat | undefined {
  return Object.values(MatchFormat).includes(raw as MatchFormat) ? (raw as MatchFormat) : undefined;
}

function useCopy(): [boolean, (text: string) => void] {
  const [copied, setCopied] = useState(false);
  return [
    copied,
    (text: string) => {
      void copyToClipboard(text).then((ok) => {
        if (!ok) return;
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1500);
      });
    },
  ];
}

const SIDE_OPTIONS: { value: PreferredSide; label: string }[] = [
  { value: 'RANDOM', label: 'Any' },
  { value: 'BLACK', label: 'Black' },
  { value: 'GOLD', label: 'Gold' },
  { value: 'SPECTATOR', label: 'Watch' },
];

function JoinRoom({ roomId }: { roomId: string }) {
  const [params] = useSearchParams();
  const format = parseFormat(params.get('format'));
  const [name, setName] = useState(() => window.localStorage.getItem('kamisado.playerName') ?? '');
  const [joined, setJoined] = useState(false);
  const [preferredSide, setPreferredSide] = useState<PreferredSide>('RANDOM');
  const [copied, copy] = useCopy();

  const join = () => {
    if (!name.trim()) return;
    try {
      window.localStorage.setItem('kamisado.playerName', name.trim());
    } catch {
      // storage unavailable: the name just isn't remembered
    }
    setJoined(true);
  };

  if (joined) return <RoomArena roomId={roomId} playerName={name.trim()} preferredSide={preferredSide} format={format} />;

  return (
    <div className="mx-auto max-w-md px-3 py-8 lg:py-16">
      <div className="panel overflow-hidden">
        <PanelHeader>
          <div className="flex items-center gap-2.5">
            <Icon name="globe" size={20} className="text-gold" />
            <h1 className="text-[17px] font-extrabold text-paper">Private room</h1>
          </div>
        </PanelHeader>
        <div className="space-y-5 p-4">
          <div>
            <p className="label">Invite link</p>
            <div className="mt-2 flex gap-2">
              <code className="min-w-0 flex-1 truncate rounded-lg bg-black/25 px-3 py-2.5 text-sm text-paper-muted">{window.location.href}</code>
              <button className="btn btn-secondary shrink-0" onClick={() => copy(window.location.href)} data-testid="copy-invite">
                <Icon name={copied ? 'check' : 'link'} size={16} /> {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
            <p className="mt-2 text-xs text-paper-faint">
              Send this link to your friend. {format && format !== MatchFormat.SINGLE_ROUND ? `Sumo series, first to ${MATCH_FORMAT_POINTS[format]}.` : 'One game.'}
            </p>
          </div>
          <div>
            <label className="label" htmlFor="player-name">
              Your name
            </label>
            <input id="player-name" className="text-input mt-2" placeholder="e.g. Hiro" value={name} maxLength={24} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && join()} />
          </div>
          <div>
            <span className="label mb-2 block">Side</span>
            <Segmented ariaLabel="Preferred side" value={preferredSide} onChange={setPreferredSide} options={SIDE_OPTIONS.map((o) => ({ ...o, testId: `side-${o.value}` }))} />
          </div>
        </div>
        <div className="border-t border-sumi-500/60 bg-sumi-850/60 p-3">
          <button disabled={!name.trim()} onClick={join} className="btn btn-primary btn-xl w-full" data-testid="enter-arena">
            Join room
          </button>
        </div>
      </div>
    </div>
  );
}

function RoomArena({ roomId, playerName, preferredSide, format }: { roomId: string; playerName: string; preferredSide: PreferredSide; format?: MatchFormat }) {
  useImmersive(true);
  const conn = useRoomConnection(roomId, playerName, preferredSide, format);
  const [copied, copy] = useCopy();
  const [symbolsEnabled] = useSymbolsEnabled();
  const [viewPly, setViewPly] = useState<number | null>(null);
  const [reviewing, setReviewing] = useState(false);
  const [alt, setAlt] = useState<{ ply: number; move: Move } | null>(null);
  const [resultKey, setResultKey] = useState<string | null>(null);
  const [confirmResign, setConfirmResign] = useState(false);
  const history = conn.history;
  const review = useReview(conn.roundStartState ?? conn.roomState?.gameState ?? (null as never), history);

  useEffect(() => {
    setViewPly(null);
    setAlt(null);
    setConfirmResign(false);
  }, [history.length]);

  if (conn.status === 'CLOSED') {
    return (
      <div className="mx-auto max-w-md px-3 py-16">
        <div className="panel p-6 text-center">
          <p className="text-lg font-extrabold text-paper">Can&apos;t reach the game server</p>
          <p className="mt-2 text-sm text-paper-muted">Check your connection, then reload to rejoin the room.</p>
          {import.meta.env.DEV && (
            <p className="mt-2 text-xs text-paper-faint">
              Dev: start it with <code>npm run dev:room-server</code>.
            </p>
          )}
          <button className="btn btn-primary mt-5" onClick={() => window.location.reload()}>
            <Icon name="refresh" size={18} /> Reload
          </button>
        </div>
      </div>
    );
  }
  if (!conn.roomState) {
    return <div className="px-4 py-20 text-center font-semibold text-paper-muted">Joining room {roomId}…</div>;
  }

  const { gameState, blackPlayer, goldPlayer, spectatorCount, yourSide } = conn.roomState;
  const spectator = yourSide === 'SPECTATOR';
  const series = gameState.matchFormat !== MatchFormat.SINGLE_ROUND;
  const finished = gameState.status !== GameStatus.IN_PROGRESS;
  const matchOver = gameState.status === GameStatus.MATCH_OVER;
  const perspective = yourSide === PlayerSide.GOLD ? PlayerSide.GOLD : PlayerSide.BLACK;
  const top = perspective === PlayerSide.BLACK ? PlayerSide.GOLD : PlayerSide.BLACK;

  const labelFor = (side: PlayerSide): SeatLabel => {
    const seat = side === PlayerSide.BLACK ? blackPlayer : goldPlayer;
    if (!seat) return { name: 'Waiting…', tag: side === PlayerSide.BLACK ? 'Black' : 'Gold' };
    const tags = [side === yourSide ? 'You' : null, !seat.connected ? 'disconnected' : null].filter(Boolean);
    return { name: seat.name, tag: tags.join(' · ') || undefined, seal: personSeal(seat.name) };
  };
  const black = labelFor(PlayerSide.BLACK);
  const gold = labelFor(PlayerSide.GOLD);
  const waiting = !blackPlayer || !goldPlayer;

  const disconnectedName =
    gameState.status === GameStatus.IN_PROGRESS && blackPlayer && !blackPlayer.connected
      ? blackPlayer.name
      : gameState.status === GameStatus.IN_PROGRESS && goldPlayer && !goldPlayer.connected
        ? goldPlayer.name
        : null;

  const emoteSenderLabel = !conn.lastEmote ? '' : conn.lastEmote.playerSide === PlayerSide.BLACK ? black.name : conn.lastEmote.playerSide === PlayerSide.GOLD ? gold.name : 'A spectator';

  const live = viewPly === null;
  const ply = viewPly ?? history.length;
  const goTo = (next: number) => {
    const c = Math.max(0, Math.min(history.length, next));
    setViewPly(c === history.length ? null : c);
    setAlt(null);
  };
  const roundStart = conn.roundStartState ?? gameState;
  const displayState = live ? gameState : ply === 0 ? roundStart : history[ply - 1]!.stateAfter;
  const displayLastMove = live ? (history[history.length - 1]?.move ?? null) : ply === 0 ? null : history[ply - 1]!.move;

  const resultOpenKey = `${gameState.currentRound}-${gameState.status}`;
  const showResult = finished && !!gameState.roundWinner && resultKey !== resultOpenKey && !reviewing;
  const openReview = () => {
    setReviewing(true);
    setResultKey(resultOpenKey);
    setViewPly(history.length > 0 ? 0 : null);
  };

  const nextRoundButton = (big: boolean) =>
    !matchOver &&
    (spectator ? (
      <p className="text-center text-sm text-paper-muted">Waiting for a player to start the next round…</p>
    ) : (
      <button className={`btn btn-primary ${big ? 'w-full py-3' : 'flex-1'}`} onClick={conn.startNextRound} data-testid="start-next-round">
        <Icon name="play" size={18} /> Start round {gameState.currentRound + 1}
      </button>
    ));

  const panel = (
    <>
      <PanelHeader
        right={
          <button className="btn btn-secondary px-3 py-1.5 text-sm" onClick={() => copy(window.location.href)} data-testid="copy-invite">
            <Icon name={copied ? 'check' : 'link'} size={15} /> {copied ? 'Copied' : 'Invite'}
          </button>
        }
      >
        <p className="truncate text-[15px] font-extrabold text-paper">{reviewing ? 'Game review' : `Room ${roomId}`}</p>
        <p className="truncate text-xs font-semibold text-paper-faint">
          {series ? `Sumo series · round ${gameState.currentRound} · first to ${MATCH_FORMAT_POINTS[gameState.matchFormat]}` : 'Single game'} · {spectatorCount} watching
        </p>
      </PanelHeader>

      {waiting && !finished && (
        <div className="m-3 rounded-lg bg-sumi-850 p-3 text-sm text-paper-muted ring-1 ring-gold/30">
          <p className="font-bold text-paper">Waiting for your opponent</p>
          <p className="mt-0.5">Send them the invite link. The game starts as soon as they join.</p>
        </div>
      )}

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
        {!spectator && <EmoteWheel onSend={conn.sendEmote} />}
        {!finished && !spectator && (
          confirmResign ? (
            <div className="flex items-center gap-2" data-testid="resign-confirm">
              <span className="flex-1 text-sm font-semibold text-paper-muted">{series ? 'Give up this round?' : 'Resign the game?'}</span>
              <button className="btn btn-secondary py-1.5" onClick={() => setConfirmResign(false)}>
                Keep playing
              </button>
              <button className="btn btn-danger py-1.5" onClick={() => conn.resign(yourSide as PlayerSide)} data-testid="resign-yes">
                Resign
              </button>
            </div>
          ) : (
            <button className="btn btn-secondary w-full" onClick={() => setConfirmResign(true)} disabled={waiting} data-testid="resign">
              <Icon name="flag" size={17} /> Resign
            </button>
          )
        )}
        {finished && (
          <div className="flex flex-wrap gap-2">
            {nextRoundButton(false)}
            {!reviewing && history.length > 0 && (
              <button className="btn btn-secondary flex-1" onClick={openReview} data-testid="view-replay">
                <Icon name="chart" size={18} /> Game review
              </button>
            )}
          </div>
        )}
        {conn.lastError && <p className="text-xs text-red-300">{conn.lastError}</p>}
      </div>
    </>
  );

  return (
    <>
      <EmoteToast emote={conn.lastEmote} senderLabel={emoteSenderLabel} />
      <GameLayout
        mobileTop={<MoveStrip history={history} current={ply} onSelect={goTo} />}
        top={<PlayerBar side={top} label={labelFor(top)} state={displayState} showClock={false} />}
        board={
          <Board
            state={displayState}
            perspective={perspective}
            selected={live ? conn.selected : null}
            legalDestinations={live ? conn.legalDestinations : []}
            symbolsEnabled={symbolsEnabled}
            interactive={live && !spectator && gameState.activePlayer === yourSide && !waiting}
            onSquareClick={conn.selectSquare}
            lastMove={displayLastMove}
            hint={!live && alt && alt.ply === ply ? alt.move : null}
            quiet={!live}
          />
        }
        overlay={
          showResult ? (
            <ResultCard
              state={gameState}
              you={spectator ? null : (yourSide as PlayerSide)}
              black={black}
              gold={gold}
              onClose={() => setResultKey(resultOpenKey)}
              actions={
                <>
                  {nextRoundButton(true)}
                  {history.length > 0 && (
                    <button className="btn btn-secondary w-full py-3" onClick={openReview}>
                      <Icon name="chart" size={18} /> Game review
                    </button>
                  )}
                </>
              }
            />
          ) : !live ? (
            <button type="button" onClick={() => goTo(history.length)} className="absolute bottom-2 left-1/2 z-40 -translate-x-1/2 rounded-full bg-sumi-900/90 px-3.5 py-1.5 text-xs font-bold text-paper shadow-lg ring-1 ring-white/10" data-testid="back-to-live">
              {finished ? 'Final position' : 'Back to the game'}
            </button>
          ) : null
        }
        bottom={<PlayerBar side={perspective} label={labelFor(perspective)} state={displayState} showClock={false} />}
        below={
          disconnectedName && (
            <div className="rounded-lg bg-amber-500/10 px-3 py-2 text-center text-sm font-semibold text-amber-200 ring-1 ring-amber-400/30">
              {disconnectedName} lost connection. They have 60 seconds to come back before the round is forfeited.
            </div>
          )
        }
        panel={panel}
        mobileBar={
          <div className="flex">
            <button className="flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-bold text-paper-muted" onClick={() => copy(window.location.href)}>
              <Icon name={copied ? 'check' : 'link'} size={22} /> Invite
            </button>
            <button className="flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-bold text-paper-muted disabled:opacity-30" disabled={ply === 0} onClick={() => goTo(ply - 1)}>
              <Icon name="chevronLeft" size={22} /> Back
            </button>
            <button className="flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-bold text-paper-muted disabled:opacity-30" disabled={ply >= history.length} onClick={() => goTo(ply + 1)}>
              <Icon name="chevronRight" size={22} /> Forward
            </button>
          </div>
        }
      />
    </>
  );
}
