import { useEffect, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';

/**
 * A new build is ready. The worker installs it immediately, but a running
 * player would then be swapped under the viewer's feet, so the reload is
 * offered instead: the app shows a bar and reloads when it is pressed.
 */
let waitingOnReload = false;
const listeners = new Set<(ready: boolean) => void>();

const updateSW = registerSW({
  immediate: true,
  onNeedRefresh() {
    waitingOnReload = true;
    for (const listener of listeners) listener(true);
  },
  onOfflineReady() {
    // Nothing to announce: the app already works from the channel cache.
  },
});

export function applyUpdate() {
  void updateSW(true);
}

export function useAppUpdate(): { ready: boolean; apply: () => void } {
  const [ready, setReady] = useState(waitingOnReload);

  useEffect(() => {
    listeners.add(setReady);
    return () => {
      listeners.delete(setReady);
    };
  }, []);

  return { ready, apply: applyUpdate };
}
