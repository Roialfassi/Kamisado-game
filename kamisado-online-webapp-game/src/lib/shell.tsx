import { ReactNode, createContext, useContext, useEffect, useState } from 'react';

/** Lets a page tell the app shell it is showing a live game, so the phone tab
 * bar steps aside for the game's own action bar. */
const ShellContext = createContext<{ setImmersive: (on: boolean) => void; immersive: boolean }>({ setImmersive: () => {}, immersive: false });

export function ShellProvider({ children }: { children: ReactNode }) {
  const [immersive, setImmersive] = useState(false);
  return <ShellContext.Provider value={{ immersive, setImmersive }}>{children}</ShellContext.Provider>;
}

export function useShell() {
  return useContext(ShellContext);
}

/** Marks the current page as immersive while mounted (and `on`). */
export function useImmersive(on: boolean) {
  const { setImmersive } = useShell();
  useEffect(() => {
    setImmersive(on);
    return () => setImmersive(false);
  }, [on, setImmersive]);
}
