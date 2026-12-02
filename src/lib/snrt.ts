import type { TvChannel } from './types';

/**
 * SNRT (Société Nationale de Radiodiffusion et de Télévision) channels.
 *
 * Their streams live on Easybroadcast and are protected: the manifest must be
 * requested with a short-lived token that the token server issues for the
 * channel path. Segment (.ts) requests are signed by the path alone, so only
 * the playlists need the token.
 */
const CDN = 'https://cdn.live.easybroadcast.io/abr_corp';
const TOKEN_SERVER = 'https://token.easybroadcast.io/all';

type SnrtSource = {
  name: string;
  slug: string;
  group: string;
  logo?: string;
};

const SOURCES: SnrtSource[] = [
  {
    name: 'Al Aoula',
    slug: '73_aloula_w1dqfwm',
    group: 'General',
    logo: 'https://i.imgur.com/IFDe2Ml.png',
  },
  {
    name: 'Al Maghribia',
    slug: '73_almaghribia_83tz85q',
    group: 'General',
    logo: 'https://i.imgur.com/7GaahYh.png',
  },
  {
    name: 'Arryadia',
    slug: '73_arryadia_k2tgcj0',
    group: 'Sports',
    logo: 'https://i.imgur.com/XjzK3gZ.png',
  },
  {
    name: 'Tamazight',
    slug: '73_tamazight_tccybxt',
    group: 'Culture',
    logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/86/Tamazight_TV_logo.svg/512px-Tamazight_TV_logo.svg.png',
  },
  {
    name: 'Arrabiaa',
    slug: '73_arrabia_hthcj4p',
    group: 'Culture',
  },
  {
    name: 'Assadissa',
    slug: '73_assadissa_7b7u5n1',
    group: 'Religious',
  },
  {
    name: 'Al Aoula Laayoune',
    slug: '73_laayoune_pgagr52',
    group: 'General',
  },
];

export const snrtChannels: TvChannel[] = SOURCES.map((source) => ({
  id: `snrt-${source.slug}`,
  name: source.name,
  group: source.group,
  logo: source.logo,
  url: `${CDN}/${source.slug}/playlist_dvr.m3u8`,
  secure: true,
  snrt: true,
}));

export type SnrtStream = {
  url: string;
  tokenQuery: string;
};

/** Asks the Easybroadcast token server for a fresh playback token. */
export async function resolveSnrtStream(channel: TvChannel): Promise<SnrtStream> {
  if (!channel.snrt) return { url: channel.url, tokenQuery: '' };

  const response = await fetch(`${TOKEN_SERVER}?url=${encodeURIComponent(channel.url)}`);
  if (!response.ok) throw new Error(`Token request failed with HTTP ${response.status}`);

  const tokenQuery = (await response.text()).trim();
  if (!/(^|&)token=/.test(tokenQuery)) throw new Error('The token server returned no token');

  return {
    url: `${channel.url}?${tokenQuery}`,
    tokenQuery,
  };
}
