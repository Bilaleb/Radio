import { extraChannels, alwanChannels, isBlockedChannel } from './channels';
import { snrtChannels } from './snrt';
import type { TvChannel } from './types';

const PLAYLIST = 'https://iptv-org.github.io/iptv/countries/ma.m3u';

/**
 * The playlist's tvg-logo links for these channels now answer 429/404, so we
 * use artwork hosted by the broadcaster or by Wikimedia instead.
 */
const LOGO_OVERRIDES: Array<[RegExp, string]> = [
  [/^medi1tv/i, 'https://upload.wikimedia.org/wikipedia/commons/c/ca/Medi_1_TV_logo.png'],
  [
    /^chadatv/i,
    'https://freebox.cdn.scw.iliad.fr/medium_Logo_chada_tv_2ee1412d38.png',
  ],
  [/^storychanneltv/i, 'https://www.storychannel.tv/favicon.ico'],
];

function logoFor(id: string, name: string, fallback?: string) {
  const compact = name.replace(/\s+/g, '').toLowerCase();
  for (const [pattern, url] of LOGO_OVERRIDES) {
    if (pattern.test(id.toLowerCase()) || pattern.test(compact)) return url;
  }
  return fallback;
}

function attributes(line: string) {
  const attrs: Record<string, string> = {};
  const pattern = /([a-zA-Z0-9_-]+)="([^"]*)"/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(line))) attrs[match[1].toLowerCase()] = match[2];
  return attrs;
}

function cleanName(name: string) {
  return name
    .replace(/\s*\((?:[^)]*p|[^)]*HD|[^)]*SD)\)\s*$/i, '')
    .replace(/\s*\[[^\]]*\]\s*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function parsePlaylist(text: string): TvChannel[] {
  const channels: TvChannel[] = [];
  let pending: Partial<TvChannel> | null = null;

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;

    if (line.startsWith('#EXTINF:')) {
      const attrs = attributes(line);
      const label = cleanName(line.slice(line.lastIndexOf(',') + 1));
      const quality = /\((\d{3,4})p\)/i.exec(line)?.[1];
      pending = {
        id: (attrs['tvg-id'] || label).replace(/@.*$/, ''),
        name: label,
        group: attrs['group-title'] || 'General',
        logo: logoFor(attrs['tvg-id'] || '', label, attrs['tvg-logo']),
        quality: quality ? Number(quality) : undefined,
      };
    } else if (line.startsWith('#')) {
      // #EXTM3U, #EXTVLCOPT (referrer/user-agent) and friends: browsers cannot honour them.
      continue;
    } else if (pending && /^https?:\/\//i.test(line)) {
      channels.push({
        id: pending.id ?? line,
        name: pending.name ?? 'Channel',
        group: pending.group ?? 'General',
        logo: pending.logo,
        quality: pending.quality,
        url: line,
        secure: line.startsWith('https:'),
      });
      pending = null;
    }
  }

  return dedupe(channels);
}

function score(channel: TvChannel) {
  return (channel.secure ? 10_000 : 0) + (channel.quality ?? 0);
}

function dedupe(channels: TvChannel[]) {
  const best = new Map<string, TvChannel>();
  for (const channel of channels) {
    const key = channel.name.toLowerCase().replace(/[^a-z0-9\u00c0-\u06ff]+/g, '');
    const current = best.get(key);
    if (!current || score(channel) > score(current)) best.set(key, channel);
  }

  return [...best.values()].sort(
    (a, b) => a.group.localeCompare(b.group) || a.name.localeCompare(b.name),
  );
}

async function fetchPlaylist(): Promise<TvChannel[]> {
  const response = await fetch(PLAYLIST);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return parsePlaylist(await response.text());
}

export async function fetchTvChannels(): Promise<TvChannel[]> {
  // The community playlist is a bonus: SNRT channels are built in, so a
  // playlist outage should not empty the TV tab.
  const playlist = await fetchPlaylist().catch(() => [] as TvChannel[]);
  return dedupe([...snrtChannels, ...extraChannels, ...alwanChannels, ...playlist]).filter(
    (channel) => !isBlockedChannel(channel),
  );
}
