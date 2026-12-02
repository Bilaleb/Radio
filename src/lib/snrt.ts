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

/** Official SNRT artwork, served over HTTPS by snrt.ma and Wikimedia. */
const LOGOS = {
  alAoula:
    'https://upload.wikimedia.org/wikipedia/commons/e/e4/%D8%B4%D8%B9%D8%A7%D8%B1_%D9%82%D9%86%D8%A7%D8%A9_%D8%A7%D9%84%D8%A3%D9%88%D9%84%D9%89_Al_Aoula_Tv_Logo.png',
  alMaghribia: 'https://www.snrt.ma/sites/default/files/2023-04/almaghribia.png',
  arryadia:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/0/03/Logo%2Barryadia%2Bmorocco.png/960px-Logo%2Barryadia%2Bmorocco.png',
  tamazight: 'https://www.snrt.ma/sites/default/files/2023-04/tamazight.png',
  arrabiaa: 'https://upload.wikimedia.org/wikipedia/commons/7/70/Logo_tv_med_arrabia_nouveau.png',
  assadissa: 'https://www.snrt.ma/sites/default/files/2023-04/assadissa.png',
  laayoune: 'https://www.snrt.ma/sites/default/files/2023-04/laayoune.png',
};

const SOURCES: SnrtSource[] = [
  {
    name: 'Al Aoula',
    slug: '73_aloula_w1dqfwm',
    group: 'General',
    logo: LOGOS.alAoula,
  },
  {
    name: 'Al Maghribia',
    slug: '73_almaghribia_83tz85q',
    group: 'General',
    logo: LOGOS.alMaghribia,
  },
  {
    name: 'Arryadia',
    slug: '73_arryadia_k2tgcj0',
    group: 'Sports',
    logo: LOGOS.arryadia,
  },
  {
    name: 'Tamazight',
    slug: '73_tamazight_tccybxt',
    group: 'Culture',
    logo: LOGOS.tamazight,
  },
  {
    name: 'Arrabiaa',
    slug: '73_arrabia_hthcj4p',
    group: 'Culture',
    logo: LOGOS.arrabiaa,
  },
  {
    name: 'Assadissa',
    slug: '73_assadissa_7b7u5n1',
    group: 'Religious',
    logo: LOGOS.assadissa,
  },
  {
    name: 'Al Aoula Laayoune',
    slug: '73_laayoune_pgagr52',
    group: 'General',
    logo: LOGOS.laayoune,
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
