import { ReactNode } from 'react';

/** The one layout every board screen shares: player strips hugging a board as large as the
 * viewport allows, and a side panel of the same height (stacked underneath on phones). */
export function GameLayout({
  top,
  bottom,
  board,
  overlay,
  below,
  panel,
  mobileTop,
  mobileBar,
}: {
  top?: ReactNode;
  bottom?: ReactNode;
  board: ReactNode;
  /** Drawn over the board (result card). */
  overlay?: ReactNode;
  /** Under the bottom strip, inside the board column (e.g. a confirmation bar). */
  below?: ReactNode;
  panel: ReactNode;
  /** Phones only: above the top strip (the horizontal move strip). */
  mobileTop?: ReactNode;
  /** Phones only: a fixed bar at the bottom of the screen (game actions). */
  mobileBar?: ReactNode;
}) {
  return (
    <div className="mx-auto flex w-full max-w-[1500px] flex-col items-center gap-2 px-3 pb-4 pt-1.5 lg:flex-row lg:items-stretch lg:justify-center lg:gap-6 lg:px-6 lg:py-5">
      {mobileTop && <div className="w-full max-w-[calc(var(--board-size)+12px)] lg:hidden">{mobileTop}</div>}
      <section className="flex w-fit flex-col gap-1.5" aria-label="Board">
        {top}
        <div className="relative">
          {board}
          {overlay}
        </div>
        {bottom}
        {below}
      </section>
      <aside className="relative w-full max-w-[calc(var(--board-size)+12px)] lg:w-[var(--panel-w)] lg:max-w-none lg:shrink-0" aria-label="Game panel">
        <div className="panel flex flex-col overflow-clip lg:absolute lg:inset-0 lg:overflow-hidden">{panel}</div>
      </aside>
      {mobileBar && (
        <div className="fixed inset-x-0 bottom-0 z-30 bg-sumi-950 pb-[env(safe-area-inset-bottom)] lg:hidden" data-testid="mobile-action-bar">
          {mobileBar}
        </div>
      )}
    </div>
  );
}

/** A titled header row for the side panel. */
export function PanelHeader({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="flex min-h-[3.25rem] items-center justify-between gap-3 border-b border-sumi-500/60 bg-sumi-850/60 px-4 py-2.5">
      <div className="min-w-0">{children}</div>
      {right && <div className="flex shrink-0 items-center gap-1">{right}</div>}
    </div>
  );
}
