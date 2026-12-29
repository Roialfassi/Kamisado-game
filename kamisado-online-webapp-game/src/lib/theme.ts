import { Color } from '@kamisado/engine';

/** This project's own enamel palette (tuned so neighbouring hues also differ in lightness). */
export const COLOR_HEX: Record<Color, string> = {
  [Color.BROWN]: '#6a3f27',
  [Color.GREEN]: '#2b8a57',
  [Color.RED]: '#c9362f',
  [Color.YELLOW]: '#efc53d',
  [Color.PINK]: '#eb9abb',
  [Color.PURPLE]: '#6d4299',
  [Color.BLUE]: '#2468b4',
  [Color.ORANGE]: '#ec7f2b',
};

export const COLOR_LABEL: Record<Color, string> = {
  [Color.BROWN]: 'Brown',
  [Color.GREEN]: 'Green',
  [Color.RED]: 'Red',
  [Color.YELLOW]: 'Yellow',
  [Color.PINK]: 'Pink',
  [Color.PURPLE]: 'Purple',
  [Color.BLUE]: 'Blue',
  [Color.ORANGE]: 'Orange',
};

/** Whether a color tile has dark tone and needs light/gold text for contrast */
export function isDarkSquare(color: Color): boolean {
  return (
    color === Color.BROWN ||
    color === Color.PURPLE ||
    color === Color.BLUE ||
    color === Color.GREEN ||
    color === Color.RED
  );
}

/** Contrast text color for foreground indicators on this color */
export function getContrastTextColor(color: Color): string {
  return isDarkSquare(color) ? '#fbf4e2' : '#221208';
}
