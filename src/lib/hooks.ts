import { useCallback, useEffect, useState } from 'react';
import { isBlockedChannel } from './channels';
import { fetchMoroccoRadio } from './radio';
import { fetchTvChannels } from './tv';
import type { RadioStation, TvChannel } from './types';

const CACHE_PREFIX = 'televasty:v1:';

function readCache<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(CACHE_PREFIX + key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeCache(key: string, value: unknown) {
  try {
    localStorage.setItem(CACHE_PREFIX + key, JSON.stringify(value));
  } catch {
    // Storage may be full or disabled; the app still works online.
  }
}

function useRemoteList<T>(key: string, loader: () => Promise<T[]>, failure: string) {
  const [state, setState] = useState(() => {
    const cached = readCache<T[]>(key);
    return { items: cached ?? ([] as T[]), loading: !cached, error: null as string | null };
  });

  const reload = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const items = await loader();
      writeCache(key, items);
      setState({ items, loading: false, error: null });
    } catch {
      setState((prev) => ({ ...prev, loading: false, error: failure }));
    }
  }, [key, loader, failure]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { ...state, reload };
}

const TV_ERROR = 'Could not load the channel list. Check your connection and try again.';
const RADIO_ERROR = 'Could not reach the radio directory. Check your connection and try again.';

export function useTvChannels() {
  const { items, loading, error, reload } = useRemoteList<TvChannel>('tv', fetchTvChannels, TV_ERROR);
  // Old cached lists can still hold removed channels, so filter on read too.
  return { channels: items.filter((channel) => !isBlockedChannel(channel)), loading, error, reload };
}

export function useRadioStations() {
  const { items, loading, error, reload } = useRemoteList<RadioStation>(
    'radio',
    fetchMoroccoRadio,
    RADIO_ERROR,
  );
  return { stations: items, loading, error, reload };
}

export function useFavorites(kind: 'tv' | 'radio') {
  const key = `televasty:favs:${kind}`;
  const [ids, setIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(ids));
    } catch {
      // Ignore storage limits.
    }
  }, [key, ids]);

  const toggle = useCallback((id: string) => {
    setIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [id, ...prev]));
  }, []);

  return { ids, toggle };
}

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice?: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

export function useInstallPrompt() {
  const [event, setEvent] = useState<InstallPromptEvent | null>(null);

  useEffect(() => {
    const handler = (raw: Event) => {
      raw.preventDefault();
      setEvent(raw as InstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const install = useCallback(async () => {
    if (!event) return;
    await event.prompt();
    setEvent(null);
  }, [event]);

  return { canInstall: Boolean(event), install };
}
