import { useCallback, useRef, useState } from 'react';

/**
 * Runs one async action at a time. `busy` state alone is not enough: two quick taps
 * can both arrive before the button re-renders as disabled, so a ref blocks the second.
 */
export function useSingleAction() {
  const running = useRef(false);
  const [busy, setBusy] = useState(false);
  const run = useCallback(async (action: () => Promise<void>) => {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    try {
      await action();
    } finally {
      running.current = false;
      setBusy(false);
    }
  }, []);
  return { busy, run };
}
