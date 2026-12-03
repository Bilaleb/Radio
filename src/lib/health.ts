import { useCallback, useEffect, useState } from 'react';

/** `/health.json`, written by scripts/check-health.mjs and committed by CI. */
export type ChannelHealth = {
  state: 'ok' | 'down';
  servers: boolean[];
};

export type Health = {
  checkedAt: string;
  channels: Record<string, ChannelHealth>;
};

export function healthFor(health: Health | null, id: string): ChannelHealth | null {
  return health?.channels[id] ?? null;
}

/** The first source the health report did not find dead, if it has one. */
export function firstHealthyIndex(report: ChannelHealth | null, count: number): number | null {
  if (!report) return null;
  for (let index = 0; index < count; index += 1) {
    if (report.servers[index] !== false) return index;
  }
  return count > 0 ? 0 : null;
}

export function useHealth(): Health | null {
  const [health, setHealth] = useState<Health | null>(null);

  const reload = useCallback(async () => {
    try {
      const response = await fetch('/health.json', { cache: 'no-store' });
      if (!response.ok) return;
      setHealth((await response.json()) as Health);
    } catch {
      // No report yet: every channel is treated as untested.
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  return health;
}
