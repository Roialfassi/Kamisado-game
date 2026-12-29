import { Color, PlayerSide, SumoRank } from '@kamisado/engine';
import { COLOR_HEX, isDarkSquare } from '../lib/theme.js';
import { EmblemShape } from './ui/Emblem.js';

export interface TowerPieceProps {
  side: PlayerSide;
  color: Color;
  sumoRank: SumoRank;
  selected?: boolean;
  symbolsEnabled?: boolean;
  /** px number, or any CSS length (e.g. '86%' to fill a board slot). */
  size?: number | string;
}

const SUMO_BADGE: Record<SumoRank, string> = {
  [SumoRank.NORMAL]: '',
  [SumoRank.SINGLE]: 'I',
  [SumoRank.DOUBLE]: 'II',
  [SumoRank.TRIPLE]: 'III',
};

/** Black is a walled keep (a notched parapet); Gold is a smooth ivory lantern.
 * The outline differs as well as the material, so sides read without colour. */
const MATERIAL = {
  [PlayerSide.BLACK]: { wall: ['#08090c', '#4b505d', '#1d2027', '#050507'], rim: ['#666c7b', '#191b21'], edge: '#030304', foot: '#121419' },
  [PlayerSide.GOLD]: { wall: ['#a98d62', '#fffaf0', '#eadcc0', '#937649'], rim: ['#ffffff', '#d9c6a2'], edge: '#6f5733', foot: '#cdb78f' },
};

const MERLONS = Array.from({ length: 12 }, (_, i) => i * 30);

/** The lantern tower, drawn from the front and slightly above: foot, lit windows,
 * and a wide enamel cap carrying the colour. Shared with the side tokens. */
export function TowerArt({ side, color, sumoRank = SumoRank.NORMAL, symbolsEnabled = true }: { side: PlayerSide; color: Color | null; sumoRank?: SumoRank; symbolsEnabled?: boolean }) {
  const black = side === PlayerSide.BLACK;
  const m = MATERIAL[side];
  const hex = color ? COLOR_HEX[color] : black ? '#2b2f39' : '#f3e8d2';
  // identical ids always hold identical gradients, so repeats in the page are harmless
  const uid = `${side}-${color ?? 'plain'}`;
  const wall = `tw-wall-${uid}`;
  const rim = `tw-rim-${uid}`;
  const cap = `tw-cap-${uid}`;

  return (
    <>
      <defs>
        <linearGradient id={wall}>
          <stop offset="0" stopColor={m.wall[0]} />
          <stop offset="0.3" stopColor={m.wall[1]} />
          <stop offset="0.62" stopColor={m.wall[2]} />
          <stop offset="1" stopColor={m.wall[3]} />
        </linearGradient>
        <linearGradient id={rim} x1="0.2" y1="0" x2="0.7" y2="1">
          <stop offset="0" stopColor={m.rim[0]} />
          <stop offset="1" stopColor={m.rim[1]} />
        </linearGradient>
        <radialGradient id={cap} cx="0.36" cy="0.25" r="0.85">
          <stop offset="0" stopColor="#fff" stopOpacity="0.42" />
          <stop offset="0.45" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.3" />
        </radialGradient>
      </defs>

      <ellipse cx="53" cy="90" rx="38" ry="8" fill="#000" opacity="0.32" />

      {/* foot */}
      <path d="M14 82v5c0 5 16 9.5 36 9.5S86 92 86 87v-5Z" fill={`url(#${wall})`} stroke={m.edge} strokeWidth="1.5" />
      <ellipse cx="50" cy="82" rx="36" ry="9.5" fill={m.foot} stroke={m.edge} strokeWidth="1" />

      {/* wall and its lit windows */}
      <path d="M13 44 22 82c3 4 14 7 28 7s25-3 28-7l9-38Z" fill={`url(#${wall})`} stroke={m.edge} strokeWidth="1.5" strokeLinejoin="round" />
      <g fill={hex} stroke={black ? '#d9a94a' : '#7d6236'} strokeWidth="1.2">
        <path d="M45.5 86.5v-5a4.5 4.5 0 0 1 9 0v5Z" />
        <path d="M30.5 84.5v-4.5a3.7 4.3 0 0 1 7.4.8v4.8Z" />
        <path d="M69.5 84.5v-4.5a3.7 4.3 0 0 0-7.4.8v4.8Z" />
      </g>

      {/* parapet */}
      <ellipse cx="50" cy="44" rx="42" ry="37.5" fill={m.edge} opacity="0.55" />
      {black && (
        <g transform="translate(50 40.5) scale(1 0.9)">
          {MERLONS.map((a) => (
            <rect key={a} x="-6" y="-44.5" width="12" height="11" rx="2" transform={`rotate(${a})`} fill={`url(#${rim})`} stroke={m.edge} strokeWidth="1.2" />
          ))}
        </g>
      )}
      <ellipse cx="50" cy="40.5" rx={black ? 39 : 42} ry={black ? 35 : 37.5} fill={`url(#${rim})`} stroke={m.edge} strokeWidth="1.5" />

      {/* enamel cap; a Sumo tower's has a heavy gold rim */}
      <ellipse cx="50" cy="40.5" rx="32.5" ry="29" fill={hex} stroke={sumoRank > SumoRank.NORMAL ? '#ffc93f' : black ? '#d9a94a' : '#a5813f'} strokeWidth={sumoRank > SumoRank.NORMAL ? 3.5 : 2} />
      <ellipse cx="50" cy="40.5" rx="31.5" ry="28" fill={`url(#${cap})`} />
      <path d="M24 32C28 19 40 14.5 51 14.5" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" opacity="0.55" />
      {color && symbolsEnabled && (
        <g transform="translate(27.8 19.5) scale(1.85 1.7)" color={isDarkSquare(color) ? '#fff6e0' : '#2a1607'}>
          <EmblemShape color={color} />
        </g>
      )}
    </>
  );
}

export function TowerPiece({ side, color, sumoRank, selected = false, symbolsEnabled = true, size = 48 }: TowerPieceProps) {
  return (
    <div
      className={`relative flex items-center justify-center transition-all duration-200 select-none ${selected ? 'scale-110 z-20' : 'z-10'}`}
      style={{ width: size, height: size }}
      data-testid="tower-piece"
      data-side={side}
      data-color={color}
    >
      <svg viewBox="0 0 100 100" className={`h-full w-full ${selected ? 'drop-shadow-[0_0_10px_rgba(255,215,0,0.9)]' : ''}`}>
        <TowerArt side={side} color={color} sumoRank={sumoRank} symbolsEnabled={symbolsEnabled} />
      </svg>

      {/* Sumo Rank Badge */}
      {sumoRank > SumoRank.NORMAL && (
        <span
          className="absolute -bottom-1 -right-1 rounded-full border border-sumi-950 bg-gold px-1.5 py-0.5 text-[10px] font-extrabold leading-none text-gold-ink"
          title={`Sumo Rank ${SUMO_BADGE[sumoRank]}`}
        >
          {SUMO_BADGE[sumoRank]}
        </span>
      )}
    </div>
  );
}
