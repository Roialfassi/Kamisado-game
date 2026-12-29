import { CSSProperties, KeyboardEvent, PointerEvent, useRef, useState } from 'react';
import { Color, Coordinate, GameState, MatchFormat, Move, MoveType, PlayerSide, SumoRank, Tower, findTowerAt } from '@kamisado/engine';
import { COLOR_HEX, isDarkSquare } from '../lib/theme.js';
import { getMustMoveTower, getPickableTowers } from '../lib/mustMove.js';
import { TowerPiece } from './TowerPiece.js';
import { Emblem } from './ui/Emblem.js';

export interface BoardProps {
  state: GameState;
  perspective: PlayerSide;
  selected: Coordinate | null;
  legalDestinations: Move[];
  symbolsEnabled: boolean;
  interactive: boolean;
  onSquareClick: (coord: Coordinate) => void;
  /** The last physical move, tinted on the board. Defaults to `state.lastMove`
   * when that is a real move (passes are not shown). */
  lastMove?: Move | null;
  /** A suggested move (from the hint button), drawn in teal. */
  hint?: Move | null;
  /** Overrides the responsive default board width (any CSS length). */
  size?: string;
  /** Hide the colour-lock rings (e.g. while browsing an earlier position). */
  quiet?: boolean;
}

function visualOrder(perspective: PlayerSide): { rows: number[]; cols: number[] } {
  if (perspective === PlayerSide.BLACK) {
    return { rows: [7, 6, 5, 4, 3, 2, 1, 0], cols: [0, 1, 2, 3, 4, 5, 6, 7] };
  }
  return { rows: [0, 1, 2, 3, 4, 5, 6, 7], cols: [7, 6, 5, 4, 3, 2, 1, 0] };
}

const sameSquare = (a: Coordinate | null | undefined, b: Coordinate | null | undefined) => !!a && !!b && a.row === b.row && a.col === b.col;

interface DragState {
  pointerId: number;
  from: Coordinate;
  towerId: string;
  startX: number;
  startY: number;
  x: number;
  y: number;
  active: boolean;
}

function squareFromPoint(clientX: number, clientY: number): Coordinate | null {
  const el = document.elementFromPoint(clientX, clientY)?.closest<HTMLElement>('[data-testid=square]');
  if (!el) return null;
  return { row: Number(el.dataset.row), col: Number(el.dataset.col) };
}

export function Board({
  state,
  perspective,
  selected,
  legalDestinations,
  symbolsEnabled,
  interactive,
  onSquareClick,
  lastMove,
  hint,
  size,
  quiet = false,
}: BoardProps) {
  const { rows, cols } = visualOrder(perspective);

  // The colour lock's forced tower is always ringed (whoever's turn it is), and
  // on a free-choice turn every movable tower of a player who can act is ringed.
  const mustMove = quiet ? null : getMustMoveTower(state);
  const mustMoveId = mustMove?.id ?? null;
  const pickable: Tower[] = interactive && !quiet ? getPickableTowers(state) : [];
  const pickableIds = new Set(pickable.map((t) => t.id));
  const destinationSet = new Map(legalDestinations.map((m) => [`${m.to.row},${m.to.col}`, m]));

  const shownLastMove = lastMove !== undefined ? lastMove : state.lastMove;
  const trail = shownLastMove && shownLastMove.type !== MoveType.PASS ? shownLastMove : null;

  const frameVars = { ...(size ? { '--board-size': size } : {}) } as CSSProperties;

  // ---- drag and drop (click-click still works; a drag is a shortcut for it) ----
  const gridRef = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<DragState | null>(null);
  const suppressClick = useRef(false);

  const canDrag = (tower: Tower | undefined): boolean => {
    if (!interactive || !tower || tower.side !== state.activePlayer) return false;
    if (mustMove) return tower.id === mustMove.id;
    return pickableIds.has(tower.id);
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || !interactive) return;
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-testid=square]');
    if (!el) return;
    const from = { row: Number(el.dataset.row), col: Number(el.dataset.col) };
    const tower = findTowerAt(state, from.row, from.col);
    if (!tower || !canDrag(tower)) return;
    const rect = gridRef.current!.getBoundingClientRect();
    setDrag({ pointerId: e.pointerId, from, towerId: tower.id, startX: e.clientX, startY: e.clientY, x: e.clientX - rect.left, y: e.clientY - rect.top, active: false });
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!drag || e.pointerId !== drag.pointerId) return;
    const rect = gridRef.current!.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    if (!drag.active) {
      if (Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) < 6) return;
      gridRef.current!.setPointerCapture(e.pointerId);
      if (!sameSquare(selected, drag.from)) onSquareClick(drag.from);
    }
    setDrag({ ...drag, x, y, active: true });
  };

  const endDrag = (e: PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    if (!drag || e.pointerId !== drag.pointerId) return;
    if (drag.active) {
      suppressClick.current = true;
      window.setTimeout(() => (suppressClick.current = false), 0);
      if (!cancelled) {
        const target = squareFromPoint(e.clientX, e.clientY);
        if (target && !sameSquare(target, drag.from)) onSquareClick(target);
      }
    }
    setDrag(null);
  };

  // Keyboard: a roving tabindex (one tab stop) moved with the arrow keys; Enter/Space click the focused square.
  const [cursor, setCursor] = useState<Coordinate | null>(null);
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const fallback: Coordinate = selected ?? getMustMoveTower(state)?.position ?? { row: rows[7]!, col: cols[0]! };
  const cur = cursor ?? fallback;
  const onGridKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return; // browser shortcuts (Alt+Left = back, Ctrl+Home...) stay theirs
    const target = (e.target as HTMLElement).closest<HTMLElement>('[data-testid=square]');
    if (!target) return;
    let vr = rows.indexOf(Number(target.dataset.row));
    let vc = cols.indexOf(Number(target.dataset.col));
    switch (e.key) {
      case 'ArrowUp':
        vr = Math.max(0, vr - 1);
        break;
      case 'ArrowDown':
        vr = Math.min(7, vr + 1);
        break;
      case 'ArrowLeft':
        vc = Math.max(0, vc - 1);
        break;
      case 'ArrowRight':
        vc = Math.min(7, vc + 1);
        break;
      case 'Home':
        vc = 0;
        break;
      case 'End':
        vc = 7;
        break;
      case 'PageUp':
        vr = 0;
        break;
      case 'PageDown':
        vr = 7;
        break;
      default:
        return;
    }
    e.preventDefault();
    e.stopPropagation(); // the game screen's own arrow-key move browsing must not also fire
    const next = { row: rows[vr]!, col: cols[vc]! };
    setCursor(next);
    buttons.current.get(`${next.row},${next.col}`)?.focus();
  };

  const draggedTower = drag?.active ? state.towers[drag.towerId] : undefined;
  // a single game has no Sumo towers worth showing (the winning tower's promotion only matters in a series)
  const rankOf = (t: Tower) => (state.matchFormat === MatchFormat.SINGLE_ROUND ? SumoRank.NORMAL : t.sumoRank);

  return (
    <div
      className="relative inline-block select-none rounded-[10px] p-[5px] sm:p-1.5"
      style={{
        ...frameVars,
        background: 'linear-gradient(160deg, #3d4450 0%, #232830 55%, #14171c 100%)',
        boxShadow: '0 18px 40px -18px rgba(0,0,0,0.9), inset 0 1px 0 rgba(255,255,255,0.12), inset 0 -1px 0 rgba(0,0,0,0.5)',
      }}
    >
      <div
        ref={gridRef}
        className="relative overflow-hidden rounded-[5px] bg-[#101216]"
        style={{ width: 'var(--board-size)', height: 'var(--board-size)', touchAction: interactive ? 'none' : undefined }}
        role="grid"
        aria-label="Kamisado board. Use the arrow keys to move between squares and Enter to select."
        aria-rowcount={8}
        aria-colcount={8}
        onKeyDown={onGridKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={(e) => endDrag(e, false)}
        onPointerCancel={(e) => endDrag(e, true)}
        onClickCapture={(e) => {
          if (suppressClick.current) {
            e.stopPropagation();
            e.preventDefault();
            suppressClick.current = false;
          }
        }}
      >
        <div className="grid h-full w-full grid-cols-8 grid-rows-8">
          {rows.map((row, vr) => (
            <div key={`row-${row}`} role="row" className="contents">
              {cols.map((col, vc) => {
                const color: Color = state.boardLayout[row]![col]!;
                const tower = findTowerAt(state, row, col);
                const key = `${row},${col}`;
                const isSelected = sameSquare(selected, { row, col });
                const destMove = destinationSet.get(key);
                const isDestination = !!destMove;
                const isPushTarget = destMove?.type === MoveType.SUMO_PUSH;
                const isMustMove = !!tower && tower.id === mustMoveId;
                const isPickable = !!tower && pickableIds.has(tower.id);
                const isTrailFrom = sameSquare(trail?.from, { row, col });
                const isTrailTo = sameSquare(trail?.to, { row, col });
                const isHintFrom = sameSquare(hint?.from, { row, col });
                const isHintTo = sameSquare(hint?.to, { row, col });
                const isDropTarget = !!drag?.active && isDestination;
                const dark = isDarkSquare(color);
                const ink = dark ? 'rgba(255,243,214,0.78)' : 'rgba(28,15,8,0.72)';

                return (
                  <button
                    type="button"
                    key={key}
                    role="gridcell"
                    ref={(el) => {
                      if (el) buttons.current.set(key, el);
                      else buttons.current.delete(key);
                    }}
                    aria-selected={isSelected}
                    aria-label={`${String.fromCharCode(97 + col)}${row + 1}, ${color} square, ${
                      tower ? `${tower.side} ${tower.color} tower${isMustMove ? ', must move this turn' : ''}` : 'empty'
                    }${isSelected ? ', selected' : ''}${isDestination ? (isPushTarget ? ', legal push' : ', legal move') : ''}${isHintFrom ? ', suggested move from here' : ''}${isHintTo ? ', suggested destination' : ''}`}
                    data-testid="square"
                    data-row={row}
                    data-col={col}
                    data-tower-side={tower?.side}
                    data-tower-color={tower?.color}
                    data-must-move={isMustMove ? 'true' : undefined}
                    aria-disabled={!interactive}
                    tabIndex={cur.row === row && cur.col === col ? 0 : -1}
                    onFocus={() => setCursor({ row, col })}
                    onClick={() => {
                      if (interactive) onSquareClick({ row, col });
                    }}
                    className={`group relative flex items-center justify-center overflow-hidden focus:outline-none focus-visible:z-30 focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-white ${
                      interactive ? (tower && canDrag(tower) ? 'cursor-grab' : 'cursor-pointer') : 'cursor-default'
                    }`}
                    style={{
                      backgroundColor: COLOR_HEX[color],
                      backgroundImage: 'radial-gradient(circle at 32% 24%, rgba(255,255,255,0.16), transparent 58%), linear-gradient(135deg, transparent 55%, rgba(0,0,0,0.16))',
                      boxShadow: isSelected
                        ? 'inset 0 0 0 3px rgba(22,17,10,0.8), inset 0 0 0 6px #fff6cf'
                        : 'inset 1px 1px 0 rgba(255,255,255,0.16), inset -1px -1px 0 rgba(0,0,0,0.22)',
                    }}
                  >
                    {/* inlaid emblem (hidden under a tower or a move dot) */}
                    {!tower && !isDestination && (
                      <span
                        className={`pointer-events-none absolute ${symbolsEnabled ? 'w-[44%] opacity-50' : 'w-[40%] opacity-[0.18]'}`}
                        style={{ color: dark ? '#fff3d1' : '#1c0f08' }}
                      >
                        <Emblem color={color} className="block w-full" />
                      </span>
                    )}

                    {/* coordinates inside the edge squares */}
                    {vc === 0 && (
                      <span className="pointer-events-none absolute left-[5%] top-[3%] text-[calc(var(--board-size)/48)] font-bold leading-none" style={{ color: ink }}>
                        {row + 1}
                      </span>
                    )}
                    {vr === 7 && (
                      <span className="pointer-events-none absolute bottom-[3%] right-[6%] text-[calc(var(--board-size)/48)] font-bold leading-none" style={{ color: ink }}>
                        {String.fromCharCode(97 + col)}
                      </span>
                    )}

                    {/* last-move trail */}
                    {(isTrailFrom || isTrailTo) && (
                      <span
                        data-testid={isTrailTo ? 'last-move-to' : 'last-move-from'}
                        className="pointer-events-none absolute inset-0"
                        style={{
                          background: isTrailTo ? 'rgba(255,240,170,0.26)' : 'rgba(255,240,170,0.16)',
                          boxShadow: isTrailTo ? 'inset 0 0 0 3px rgba(255,240,170,0.75)' : 'inset 0 0 0 2px rgba(255,240,170,0.45)',
                        }}
                      />
                    )}

                    {/* legal destination: a flat, translucent dot - never mistaken for a tower's gem */}
                    {isDestination && !isPushTarget && (
                      <span
                        data-testid="legal-destination"
                        className={`pointer-events-none absolute z-10 rounded-full transition-transform duration-100 group-hover:scale-125 ${isDropTarget ? 'scale-125' : ''}`}
                        style={{
                          width: '30%',
                          height: '30%',
                          backgroundColor: dark ? 'rgba(255,255,255,0.42)' : 'rgba(0,0,0,0.3)',
                        }}
                      />
                    )}

                    {/* sumo push target */}
                    {isDestination && isPushTarget && (
                      <span
                        data-testid="legal-destination"
                        className="pointer-events-none absolute inset-0 z-[26] flex items-center justify-center bg-red-600/30 ring-4 ring-inset ring-red-500"
                      >
                        <span className="rounded bg-red-700/90 px-1 text-[10px] font-extrabold tracking-tight text-white shadow">PUSH</span>
                      </span>
                    )}

                    {isHintFrom && <span className="hint-from" data-testid="hint-from" />}
                    {isHintTo && <span className="hint-to" data-testid="hint-to" />}
                    {isMustMove && <span className="must-move-halo" data-testid="must-move-halo" />}
                    {isPickable && !isSelected && <span className="pickable-ring" data-testid="pickable-ring" />}
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        {/* Tower layer: each piece keeps its DOM node (keyed by id) and is moved
            with a transform, so a move renders as a smooth slide. */}
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          {Object.values(state.towers).map((tower) => {
            const vRow = rows.indexOf(tower.position.row);
            const vCol = cols.indexOf(tower.position.col);
            const lifted = sameSquare(selected, tower.position);
            return (
              <div
                key={tower.id}
                className="tower-slot"
                data-testid="tower-slot"
                data-tower-id={tower.id}
                data-dragging={draggedTower?.id === tower.id ? 'true' : undefined}
                style={{ transform: `translate(${vCol * 100}%, ${vRow * 100}%)`, zIndex: lifted ? 30 : 20 }}
              >
                <TowerPiece side={tower.side} color={tower.color} sumoRank={rankOf(tower)} selected={lifted} symbolsEnabled={symbolsEnabled} size="88%" />
              </div>
            );
          })}
          {draggedTower && drag && (
            <div className="drag-ghost" style={{ left: drag.x, top: drag.y }}>
              <TowerPiece side={draggedTower.side} color={draggedTower.color} sumoRank={rankOf(draggedTower)} symbolsEnabled={symbolsEnabled} size="88%" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
