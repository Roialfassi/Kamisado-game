import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { GameStatus, MatchFormat, PlayerSide, createGame } from '@kamisado/engine';
import { LEVEL_INFO } from '../ai/botClient.js';
import { Board } from '../components/Board.js';
import { GameLayout } from '../components/GameLayout.js';
import { GameScreen } from '../components/GameScreen.js';
import { PlayerBar, SeatLabel } from '../components/PlayerBar.js';
import { GameSetupValue, OpponentKind, PlaySetup, SetupDraft, ctaLabel, resolveSetup } from '../components/PlaySetup.js';
import { Icon } from '../components/ui/Icon.js';
import { FORMAT_LABELS } from '../lib/matchFormats.js';
import { BOT_SEAL } from '../lib/opponents.js';
import { generateRoomSlug } from '../lib/roomSlug.js';
import { RebuiltGame, SavedGame, clearSavedGame, loadSavedGame, rebuildSavedGame } from '../lib/savedGame.js';
import { useSymbolsEnabled } from '../lib/usePreferences.js';
import { Controller } from '../state/useKamisadoGame.js';

interface ActiveGame {
  setup: GameSetupValue;
  /** Bumped to remount the game (rematch with swapped sides). */
  key: number;
  resume: RebuiltGame | null;
}

function controllerLabel(c: Controller): string {
  return c === 'HUMAN' ? 'you' : LEVEL_INFO[c].label;
}

function describeSaved(saved: SavedGame): string {
  const { setup, roundStart, moves } = saved;
  const vs = setup.black === 'HUMAN' && setup.gold === 'HUMAN' ? 'Play locally' : `vs ${controllerLabel(setup.black === 'HUMAN' ? setup.gold : setup.black)}`;
  const series = setup.format !== MatchFormat.SINGLE_ROUND ? `${FORMAT_LABELS[setup.format]} series, round ${roundStart.currentRound} · ` : '';
  return `${vs} · ${series}${moves.length} move${moves.length === 1 ? '' : 's'} played`;
}

function kindFromParam(mode: string | null): OpponentKind {
  if (mode === 'hotseat' || mode === 'local') return 'local';
  if (mode === 'online') return 'online';
  return 'computer';
}

/** `/play` (a single game) and `/series` (a Sumo series): the board on the left, the new-game panel on the right. */
export default function Play({ series }: { series: boolean }) {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [game, setGame] = useState<ActiveGame | null>(null);
  const [draft, setDraft] = useState<SetupDraft>(() => ({
    kind: kindFromParam(params.get('mode')),
    bot: 'RONIN',
    side: 'BLACK',
    timeId: 'untimed',
    blunderGuard: false,
    format: series ? MatchFormat.STANDARD : MatchFormat.SINGLE_ROUND,
  }));
  const [savedVersion, setSavedVersion] = useState(0);
  const [symbolsEnabled] = useSymbolsEnabled();
  const preview = useMemo(() => createGame(MatchFormat.SINGLE_ROUND), []);

  // a save is only offered when it replays cleanly through the engine, and on the page for its kind of game
  const saved = useMemo(() => {
    void savedVersion;
    const raw = loadSavedGame();
    if (!raw) return null;
    const rebuilt = rebuildSavedGame(raw);
    if (!rebuilt) {
      clearSavedGame();
      return null;
    }
    if ((raw.setup.format !== MatchFormat.SINGLE_ROUND) !== series) return null;
    return { raw, rebuilt };
  }, [savedVersion, series]);

  if (game) {
    return (
      <GameScreen
        key={`${series}-${game.key}`}
        setup={game.setup}
        resume={game.resume}
        onExitSetup={() => {
          setSavedVersion((v) => v + 1);
          setGame(null);
        }}
        onSwapSides={() => {
          clearSavedGame();
          setGame({ setup: { ...game.setup, black: game.setup.gold, gold: game.setup.black }, key: game.key + 1, resume: null });
        }}
      />
    );
  }

  const start = () => {
    if (draft.kind === 'online') {
      navigate(`/room/${generateRoomSlug()}${series ? `?format=${draft.format}` : ''}`);
      return;
    }
    clearSavedGame();
    setGame({ setup: resolveSetup(draft), key: 0, resume: null });
  };

  // the strips preview who you are about to play
  const mineIsGold = draft.kind === 'computer' && draft.side === 'GOLD';
  const opponentLabel: SeatLabel =
    draft.kind === 'computer'
      ? { name: LEVEL_INFO[draft.bot].label, tag: 'Computer', seal: BOT_SEAL[draft.bot] }
      : draft.kind === 'local'
        ? { name: mineIsGold ? 'Black' : 'Gold', tag: 'Player 2' }
        : { name: 'Your friend', tag: 'Online' };
  const myLabel: SeatLabel = draft.kind === 'local' ? { name: 'Black', tag: 'Player 1' } : { name: 'You' };
  const mySide = mineIsGold ? PlayerSide.GOLD : PlayerSide.BLACK;
  const theirSide = mineIsGold ? PlayerSide.BLACK : PlayerSide.GOLD;
  const idle = { ...preview, matchFormat: draft.format, status: GameStatus.NOT_STARTED };

  const intro =
    draft.kind === 'computer'
      ? 'Pick your opponent, your side and a clock.'
      : draft.kind === 'local'
        ? 'Two players take turns on this screen. Pick a clock if you want one.'
        : 'You’ll get a link to send to your friend.';

  // The board is only a preview until the game starts: dim it and say so.
  const notStarted = (
    <div className="absolute inset-0 z-30 flex items-center justify-center rounded-[10px] bg-sumi-950/60 p-4 backdrop-blur-[1.5px]" data-testid="not-started">
      <div className="panel-raised w-full max-w-[20rem] animate-pop-in p-5 text-center">
        <span className="chip bg-sumi-600 text-paper-muted">Not started yet</span>
        <h2 className="mt-3 font-brand text-2xl font-extrabold text-paper">{draft.kind === 'local' ? 'New local game' : series ? 'New Sumo series' : 'New game'}</h2>
        <p className="mt-1.5 text-sm leading-relaxed text-paper-muted">
          {intro} <span className="hidden lg:inline">Settings are on the right.</span>
          <span className="lg:hidden">Settings are below the board.</span>
        </p>
        <button onClick={start} className="btn btn-primary mt-4 hidden w-full py-3 lg:flex" data-testid="overlay-start">
          {ctaLabel(draft, series)}
        </button>
      </div>
    </div>
  );

  const resumeCard = saved && (
    <div className="rounded-lg bg-sumi-850 p-3 ring-1 ring-gold/30" data-testid="resume-card">
      <p className="text-sm font-extrabold text-paper">Unfinished game</p>
      <p className="mt-0.5 text-[13px] text-paper-muted">{describeSaved(saved.raw)}</p>
      <div className="mt-3 flex gap-2">
        <button className="btn btn-primary flex-1 py-1.5" data-testid="resume-saved" onClick={() => setGame({ setup: { ...saved.raw.setup, timeControl: null }, key: 0, resume: saved.rebuilt })}>
          <Icon name="play" size={16} /> Resume
        </button>
        <button
          className="btn btn-secondary py-1.5"
          data-testid="discard-saved"
          onClick={() => {
            clearSavedGame();
            setSavedVersion((v) => v + 1);
          }}
        >
          Discard
        </button>
      </div>
    </div>
  );

  return (
    <GameLayout
      top={<PlayerBar side={theirSide} label={opponentLabel} state={idle} showClock={false} />}
      board={
        <Board
          state={idle}
          perspective={mySide}
          selected={null}
          legalDestinations={[]}
          symbolsEnabled={symbolsEnabled}
          interactive={false}
          onSquareClick={() => {}}
          lastMove={null}
          quiet
        />
      }
      overlay={notStarted}
      bottom={<PlayerBar side={mySide} label={myLabel} state={idle} showClock={false} />}
      panel={<PlaySetup series={series} draft={draft} onChange={setDraft} onStart={start} resume={resumeCard} />}
    />
  );
}
