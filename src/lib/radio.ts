import type { RadioStation } from './types';

type RawStation = {
  stationuuid: string;
  name: string;
  url: string;
  url_resolved: string;
  homepage?: string;
  favicon?: string;
  tags?: string;
  state?: string;
  language?: string;
  codec?: string;
  bitrate?: number;
  hls?: number;
};

const MIRRORS = [
  'https://de1.api.radio-browser.info',
  'https://de2.api.radio-browser.info',
  'https://nl1.api.radio-browser.info',
  'https://at1.api.radio-browser.info',
];

const QUERY =
  '/json/stations/bycountrycodeexact/MA?hidebroken=true&limit=400&order=clickcount&reverse=true';

export async function fetchMoroccoRadio(): Promise<RadioStation[]> {
  let lastError: unknown = null;

  for (const base of MIRRORS) {
    try {
      const response = await fetch(base + QUERY, {
        headers: { Accept: 'application/json' },
      });
      if (!response.ok) {
        lastError = new Error(`HTTP ${response.status}`);
        continue;
      }

      const raw = (await response.json()) as RawStation[];
      const stations: RadioStation[] = [];
      const seen = new Set<string>();

      for (const item of raw) {
        const url = (item.url_resolved || item.url || '').trim();
        const name = (item.name || '').trim();
        if (!url || !name || !/^https?:\/\//i.test(url)) continue;

        const key = name.toLowerCase().replace(/\s+/g, ' ');
        if (seen.has(key)) continue;
        seen.add(key);

        stations.push({
          id: item.stationuuid,
          name,
          url,
          homepage: item.homepage,
          favicon: item.favicon,
          tags: item.tags ?? '',
          state: item.state,
          language: item.language,
          codec: item.codec,
          bitrate: item.bitrate,
          hls: item.hls === 1 || /\.m3u8(\?|$)/i.test(url),
          secure: url.startsWith('https:'),
        });
      }

      if (stations.length) return stations;
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError instanceof Error ? lastError : new Error('Radio directory unavailable');
}
