import type { ReactNode } from 'react';
import { Color } from '@kamisado/engine';

/** One emblem per colour, drawn for this project on a 24px grid. Each has its own
 * silhouette, so a colour can be told apart by shape alone. */
const EMBLEMS: Record<Color, ReactNode> = {
  // mountain, with a snow line
  [Color.BROWN]: (
    <>
      <path d="M9.2 4.2 12.3 9.5 11 11.2 9.2 9.8 7.4 11.2 6.1 9.5Z" />
      <path d="M5.1 11.3 7.3 13.3 9.2 11.9 11.3 13.4 13.3 11.2 15 8.6 22.5 20.5H1Z" />
    </>
  ),
  // leaf, split by its vein
  [Color.GREEN]: (
    <>
      <path d="M20.5 2.5C9.5 3 3.2 8 4.3 16.2L16 7.5 6 18.7C15.5 21 21.5 14 20.5 2.5Z" />
      <path d="M5.3 16.8 2.5 20.6 4 22 7 18.4Z" />
    </>
  ),
  // flame
  [Color.RED]: (
    <path
      fillRule="evenodd"
      d="M13 1.5C13.8 6 19.5 8.8 19.5 14.7A7.5 7.5 0 0 1 4.5 14.7C4.5 11.3 6.5 9.3 7.3 6.5 8.9 7.5 9.7 8.8 9.9 10.3 12 8.3 13.2 5.2 13 1.5ZM12.3 12.5C11.8 14.3 9.3 15.2 9.3 17.5A2.8 2.8 0 0 0 14.9 17.5C14.9 15.5 13.2 14.7 12.3 12.5Z"
    />
  ),
  // sun
  [Color.YELLOW]: (
    <>
      <circle cx="12" cy="12" r="4.8" />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
        <path key={a} d="M10.3 5.6 12 1.2 13.7 5.6Z" transform={`rotate(${a} 12 12)`} />
      ))}
    </>
  ),
  // blossom
  [Color.PINK]: (
    <>
      {[0, 72, 144, 216, 288].map((a) => (
        <path key={a} d="M12 10.2C7.8 7.6 8 2.8 10.7 1.7L12 3.2 13.3 1.7C16 2.8 16.2 7.6 12 10.2Z" transform={`rotate(${a} 12 12.5)`} />
      ))}
      <circle cx="12" cy="12.5" r="1.3" />
    </>
  ),
  // crescent moon and star
  [Color.PURPLE]: (
    <>
      <path d="M13.5 2.3A10 10 0 1 0 21.8 15.5 8.3 8.3 0 0 1 13.5 2.3Z" />
      <path d="M18.5 4 19.5 7 22.5 8 19.5 9 18.5 12 17.5 9 14.5 8 17.5 7Z" />
    </>
  ),
  // waves
  [Color.BLUE]: (
    <g fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
      <path d="M2.5 7.5c3.2-3.8 6.3-3.8 9.5 0s6.3 3.8 9.5 0" />
      <path d="M2.5 13c3.2-3.8 6.3-3.8 9.5 0s6.3 3.8 9.5 0" />
      <path d="M2.5 18.5c3.2-3.8 6.3-3.8 9.5 0s6.3 3.8 9.5 0" />
    </g>
  ),
  // fox
  [Color.ORANGE]: (
    <path fillRule="evenodd" d="M2.5 2.5 9 6.8H15L21.5 2.5 21 13 12 21.8 3 13ZM6.3 11.3 10.2 14.3 9.8 11.9ZM17.7 11.3 13.8 14.3 14.2 11.9ZM10.6 17.5 12 19 13.4 17.5Z" />
  ),
};

/** The emblem's shapes only, for nesting inside another SVG. Coloured by `currentColor`. */
export function EmblemShape({ color }: { color: Color }) {
  return <g fill="currentColor">{EMBLEMS[color]}</g>;
}

export function Emblem({ color, className = '' }: { color: Color; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <EmblemShape color={color} />
    </svg>
  );
}
