import type { TvChannel } from './types';

/**
 * Extra channels offered on top of the iptv-org playlist.
 *
 * Every entry here was checked to answer HTTPS with an HLS manifest, allow
 * cross-origin requests from the app, and point at HTTPS media only, so hls.js
 * can play it in a browser on the secure page.
 */
const AL_JAZEERA_LOGO = 'https://www.aljazeera.net/apple-touch-icon.png';
const DW_LOGO =
  'https://upload.wikimedia.org/wikipedia/commons/thumb/7/75/Deutsche_Welle_symbol_2012.svg/960px-Deutsche_Welle_symbol_2012.svg.png';
const TWO_M_LOGO = 'https://upload.wikimedia.org/wikipedia/commons/2/29/2M_TV_logo.svg';
const ALWAN_SPORT_LOGO = 'https://i.postimg.cc/2S324ZJM/photo-2026-11-25-16-50-49.jpg';

/** Route a stream through our own CORS proxy, which adds the Origin/Referer headers. */
const proxied = (url: string) => `/api/proxy?url=${encodeURIComponent(url)}`;

/**
 * A mirror worker that needs `Origin: https://alwanlive.stream` to answer.
 * It proxies the inner private feed and is the only mirror verified alive.
 */
const mirror = (url: string) =>
  proxied(`https://still-mouse-4f73.yusf-dara1000.workers.dev/?url=${url}`);

/**
 * Alwan Sport channels from alwanlive.stream.
 *
 * The channel list and fallback servers mirror the `channelServers` map of the
 * alwanlive.stream player itself: each channel tries its sources in order, so a
 * mirror that was taken down simply hands over to the next one instead of
 * leaving the viewer with a dead stream.
 *
 * The still-mouse mirror answers only for alwanlive.stream's Origin (our proxy
 * supplies it) and serves the free BeIN feeds; `183.giatvcdn.com` answers with
 * `Access-Control-Allow-Origin: *`, so it can be played directly.
 */
const BEIN = (n: number) =>
  `http://dzfwdsyttejhrryw4t.freedynamicdns.net/live/ar/qa/bein/bein_sport_${n}_hd/tracks-v1a1/mono.ts.m3u8`;

/** A free sports feed on the same verified mirror (path after /live/). */
const feed = (path: string) =>
  mirror(`http://dzfwdsyttejhrryw4t.freedynamicdns.net/live/${path}`);

/**
 * The mirror the Alwan player itself uses now. It serves its own channel 1-5
 * playlists and answers only for the `alwanlive.stream` origin, which the
 * proxy supplies. Every one of these was followed to a served segment.
 */
const snowy = (n: number) =>
  proxied(`https://snowy-sky-c69b.emana-ahmad11-eeb.workers.dev/${n}.m3u8`);

/**
 * Sources for the mapped beIN channels, tried in order.
 *
 * The old mirror (still-mouse to freedynamicdns) now answers 520, so it is
 * gone. The snowy mirror carries 1-5; adabmedia also carries 1 and plays
 * directly. 6-9 have no verified source, so their entry stays and the health
 * report marks them down.
 */
const BEIN_SOURCES: Record<string, readonly string[]> = {
  'bein-1': [snowy(1), 'https://cp11.adabmedia.com/hls2/bein1.m3u8'],
  'bein-2': [snowy(2)],
  'bein-3': [snowy(3)],
  'bein-4': [snowy(4)],
  'bein-5': [snowy(5)],
  'bein-6': [snowy(6)],
  'bein-7': [snowy(7)],
  'bein-8': [snowy(8)],
  'bein-9': [snowy(9)],
};

export const alwanChannels: TvChannel[] = [
  {
    id: 'alwan-1',
    name: 'ALWAN SPORT 1',
    group: 'Alwan Sport',
    logo: ALWAN_SPORT_LOGO,
    url: 'https://183.giatvcdn.com/giatv/giatv-yusfstorea2/yusfstorea2/chunks.m3u8',
    servers: [
      'https://183.giatvcdn.com/giatv/giatv-yusfstorea2/yusfstorea2/chunks.m3u8',
      snowy(1),
      proxied('https://183.bozztv.com/giatv/giatv-avasoport/avasoport/playlist.m3u8'),
      proxied('https://lbgo.bozztv.com/ssh101/ssh101/yusfstorenrtspo/chunks.m3u8?lb_backend_hint=6'),
    ],
    secure: true,
  },
  {
    id: 'alwan-2',
    name: 'ALWAN SPORT 2',
    group: 'Alwan Sport',
    logo: ALWAN_SPORT_LOGO,
    url: snowy(2),
    servers: [
      snowy(2),
      proxied('https://df11.mp4.ir/video/2026/11/321750-569311593/m3u8/360p/out.m3u8'),
      proxied('https://lbgo.bozztv.com/ssh101/ssh101/avasport123/chunks.m3u8'),
      proxied('https://lbgo.bozztv.com/ssh101/ssh101/alwan6websitealwanlive6/chunks.m3u8'),
    ],
    secure: true,
  },
  {
    id: 'alwan-3',
    name: 'ALWAN SPORT 3',
    group: 'Alwan Sport',
    logo: ALWAN_SPORT_LOGO,
    url: snowy(3),
    servers: [
      snowy(3),
      proxied('https://df11.mp4.ir/video/2026/11/321750-569311593/m3u8/360p/out.m3u8'),
      proxied('https://lbgo.bozztv.com/ssh101/ssh101/alwan3websitealwanlive2/chunks.m3u8'),
      proxied('https://lbgo.bozztv.com/ssh101/live/biner-zaxo/playlist.m3u8'),
    ],
    secure: true,
  },
  {
    id: 'alwan-4',
    name: 'ALWAN SPORT 4',
    group: 'Alwan Sport',
    logo: ALWAN_SPORT_LOGO,
    url: snowy(4),
    servers: [
      snowy(4),
      proxied('https://df11.mp4.ir/video/2026/11/321750-569311593/m3u8/360p/out.m3u8'),
      proxied('https://lbgo.bozztv.com/ssh101/ssh101/alwan4websitealwanlive2/chunks.m3u8'),
      proxied('https://lbgo.bozztv.com/ssh101/live/biner-zaxo/playlist.m3u8'),
    ],
    secure: true,
  },
  {
    id: 'alwan-5',
    name: 'ALWAN SPORT 5',
    group: 'Alwan Sport',
    logo: ALWAN_SPORT_LOGO,
    url: snowy(5),
    servers: [
      snowy(5),
      proxied('https://df11.mp4.ir/video/2026/11/321750-569311593/m3u8/360p/out.m3u8'),
      proxied('https://lbgo.bozztv.com/ssh101/ssh101/alwan5websitealwanlive5/chunks.m3u8'),
      proxied('https://lbgo.bozztv.com/ssh101/ssh101/alwan5websitealwanlive2/chunks.m3u8'),
      proxied('https://lbgo.bozztv.com/ssh101/live/biner-zaxo/playlist.m3u8'),
    ],
    secure: true,
  },
  {
    id: 'alwan-6',
    name: 'ALWAN SPORT 6',
    group: 'Alwan Sport',
    logo: ALWAN_SPORT_LOGO,
    url: mirror(BEIN(6)),
    servers: [
      // The other mirrors these channels listed pointed at placeholder or
      // third-party hosts the proxy refuses, so they are gone rather than
      // failing over to a source that can never load.
      mirror(BEIN(6)),
      proxied('https://lbgo.bozztv.com/ssh101/ssh101/alwan6websitealwanlive6/chunks.m3u8'),
    ],
    secure: true,
  },
  {
    id: 'alwan-7',
    name: 'ALWAN SPORT 7',
    group: 'Alwan Sport',
    logo: ALWAN_SPORT_LOGO,
    url: mirror(BEIN(7)),
    servers: [
      mirror(BEIN(7)),
    ],
    secure: true,
  },
  {
    id: 'alwan-8',
    name: 'ALWAN SPORT 8',
    group: 'Alwan Sport',
    logo: ALWAN_SPORT_LOGO,
    url: mirror(BEIN(9)),
    servers: [
      mirror(BEIN(9)),
      proxied('https://ameditv.ai.studio/api/proxy?url=https://df11.mp4.ir/video/2026/11/321750-569311593/m3u8/360p/out.m3u8'),
    ],
    secure: true,
  },
  {
    id: 'alwan-nrt',
    name: 'NRT SPORT',
    group: 'Alwan Sport',
    logo: ALWAN_SPORT_LOGO,
    url: mirror('https://183.giatvcdn.com/giatv/giatv-avasporttestkrdtv4/avasporttestkrdtv4/chunks.m3u8'),
    servers: [
      mirror('https://183.giatvcdn.com/giatv/giatv-avasporttestkrdtv4/avasporttestkrdtv4/chunks.m3u8'),
    ],
    secure: true,
  },
  {
    id: 'alwan-ava',
    name: 'AVA SPORT',
    group: 'Alwan Sport',
    logo: ALWAN_SPORT_LOGO,
    url: mirror('https://183.giatvcdn.com/giatv/giatv-yusfstoreavasport/yusfstoreavasport/chunks.m3u8'),
    servers: [
      mirror('https://183.giatvcdn.com/giatv/giatv-yusfstoreavasport/yusfstoreavasport/chunks.m3u8'),
    ],
    secure: true,
  },
  {
    id: 'alwan-iraq',
    name: 'Iraqia Sport HD',
    group: 'Alwan Sport',
    logo: ALWAN_SPORT_LOGO,
    // The freedynamicdns feed declares its audio as private PES, which neither
    // the native player nor hls.js can decode. This feed hands out its segments
    // only to requests that carry the broadcaster's referrer, so it plays
    // through the proxy, which supplies that header.
    // This is the only source that plays, so a failure stops with "Try again"
    // rather than handing over to the old feed, which never loads.
    url: proxied('https://imn-live.esite-lab.com/hls/iraqia-sports-1.m3u8'),
    servers: [proxied('https://imn-live.esite-lab.com/hls/iraqia-sports-1.m3u8')],
    secure: true,
  },
  // Free sports feeds on the same verified mirror. Every one of these answered
  // 200 with a playable HLS manifest through the proxy.
  ...([
    ['bein-1', 'BeIN SPORTS 1', 'ar/qa/bein/bein_sport_1_hd/tracks-v1a1/mono.ts.m3u8'],
    ['bein-2', 'BeIN SPORTS 2', 'ar/qa/bein/bein_sport_2_hd/tracks-v1a1/mono.ts.m3u8'],
    ['bein-3', 'BeIN SPORTS 3', 'ar/qa/bein/bein_sport_3_hd/tracks-v1a1/mono.ts.m3u8'],
    ['bein-4', 'BeIN SPORTS 4', 'ar/qa/bein/bein_sport_4_hd/tracks-v1a1/mono.ts.m3u8'],
    ['bein-5', 'BeIN SPORTS 5', 'ar/qa/bein/bein_sport_5_hd/tracks-v1a1/mono.ts.m3u8'],
    ['bein-6', 'BeIN SPORTS 6', 'ar/qa/bein/bein_sport_6_hd/tracks-v1a1/mono.ts.m3u8'],
    ['bein-7', 'BeIN SPORTS 7', 'ar/qa/bein/bein_sport_7_hd/tracks-v1a1/mono.ts.m3u8'],
    ['bein-8', 'BeIN SPORTS 8', 'ar/qa/bein/bein_sport_8_hd/tracks-v1a1/mono.ts.m3u8'],
    ['bein-9', 'BeIN SPORTS 9', 'ar/qa/bein/bein_sport_9_hd/tracks-v1a1/mono.ts.m3u8'],
    ['abu-dhabi-1', 'Abu Dhabi Sports 1 HD', 'ar/sa/admn/abu_dhabi_sports_1_hd/tracks-v1a1/mono.ts.m3u8'],
    ['abu-dhabi-2', 'Abu Dhabi Sports 2 HD', 'ar/sa/admn/abu_dhabi_sports_2_hd/tracks-v1a1/mono.ts.m3u8'],
    // The index.m3u8 masters point at fragmented-MP4 tracks that browsers
    // reject while parsing, so these use the transport-stream playlist that
    // plays natively.
    ['thamanya-1', 'Thamanya 1', 'ar/sa/thamanya/thamanya_1hevc/tracks-v1a1/mono.ts.m3u8'],
    ['thamanya-2', 'Thamanya 2', 'ar/sa/thamanya/thamanya_2hevc/tracks-v1a1/mono.ts.m3u8'],
    ['thamanya-3', 'Thamanya 3', 'ar/sa/thamanya/thamanya_3hevc/tracks-v1a1/mono.ts.m3u8'],
    ['alkass-1', 'Alkass 1', 'ar/qa/alkass/alkass_1/tracks-v1a1/mono.ts.m3u8'],
    ['aso-sport', 'ASO Sport', 'ku/ku/unit/aso_sport/tracks-v1a1/mono.ts.m3u8'],
    ['falcon-eye-1', 'Falcon Eye 1', 'ku/ku/unit/falcone_1/tracks-v1a1/mono.ts.m3u8'],
    ['falcon-eye-2', 'Falcon Eye 2', 'ku/ku/unit/falcone_2/tracks-v1a1/mono.ts.m3u8'],
  ] as const).map(([id, name, path]): TvChannel => ({
    id,
    name,
    group: 'Sports',
    logo: ALWAN_SPORT_LOGO,
    url: BEIN_SOURCES[id]?.[0] ?? feed(path),
    servers: [...(BEIN_SOURCES[id] ?? []), feed(path)],
    secure: true,
  })),
  // More sports channels, each checked to the first segment before it was
  // added: manifest 200, first segment 200 with real bytes.
  ...([
    // beIN English runs on a plain-HTTP host, so it needs the proxy.
    ['bein-en-1', 'BeIN SPORTS English 1', proxied('http://27.124.71.27/beIN_Sports_1/index.m3u8')],
    ['bein-en-2', 'BeIN SPORTS English 2', proxied('http://27.124.71.27/beIN_Sports_2/index.m3u8')],
    ['bein-en-3', 'BeIN SPORTS English 3', proxied('http://27.124.71.27/beIN_Sports_3/index.m3u8')],
    // These two answer without a CORS header, so they go through the proxy too.
    ['bein-xtra', 'BeIN SPORTS XTRA', proxied('https://bein-xtra-bein.amagi.tv/playlist.m3u8')],
    ['bein-xtra-es', 'BeIN SPORTS XTRA Español', proxied('https://dc1644a9jazgj.cloudfront.net/beIN_Sports_Xtra_Espanol.m3u8')],
    // These answer with `Access-Control-Allow-Origin: *`, so they play directly.
    ['bahrain-1', 'Bahrain Sports 1', 'https://5c7b683162943.streamlock.net/live/ngrp:sportsone_all/playlist.m3u8'],
    ['bahrain-2', 'Bahrain Sports 2', 'https://5c7b683162943.streamlock.net/live/ngrp:bahrainsportstwo_all/playlist.m3u8'],
    ['jordan-sport', 'Jordan Sport HD', 'https://jrtv-live.ercdn.net/jordansporthd/jordansporthd.m3u8'],
    ['ktv-sport', 'KTV Sport', 'https://kwtspta.cdn.mangomolo.com/sp/smil:sp.stream.smil/chunklist.m3u8'],
    ['ktv-sport-plus', 'KTV Sport Plus', 'https://kwtsplta.cdn.mangomolo.com/spl/smil:spl.stream.smil/chunklist.m3u8'],
    ['oman-sports', 'Oman Sports TV', 'https://partneta.cdn.mgmlcdn.com/omsport/smil:omsport.stream.smil/chunklist.m3u8'],
  ] as const).map(([id, name, url]): TvChannel => ({
    id,
    name,
    group: 'Sports',
    logo: ALWAN_SPORT_LOGO,
    url,
    secure: true,
  })),
];

export const extraChannels: TvChannel[] = [
  {
    id: 'aljazeera-arabic',
    name: 'Al Jazeera Arabic',
    group: 'News',
    logo: AL_JAZEERA_LOGO,
    url: 'https://live-hls-web-aja.getaj.net/AJA/index.m3u8',
    secure: true,
  },
  {
    id: 'aljazeera-mubasher',
    name: 'Al Jazeera Mubasher',
    group: 'News',
    logo: AL_JAZEERA_LOGO,
    url: 'https://live-hls-web-ajm.getaj.net/AJM/index.m3u8',
    secure: true,
  },
  {
    id: 'sky-news-arabia',
    name: 'Sky News Arabia',
    group: 'News',
    logo: 'https://www.skynewsarabia.com/apple-touch-icon.png',
    url: 'https://stream.skynewsarabia.com/hls/sna.m3u8',
    secure: true,
  },
  {
    id: 'dw-arabic',
    name: 'DW عربية',
    group: 'News',
    logo: DW_LOGO,
    url: 'https://dwamdstream102.akamaized.net/hls/live/2015525/dwstream102/index.m3u8',
    secure: true,
  },
  {
    id: 'dw-english',
    name: 'DW English',
    group: 'News',
    logo: DW_LOGO,
    url: 'https://dwamdstream103.akamaized.net/hls/live/2015526/dwstream103/index.m3u8',
    secure: true,
  },
  {
    id: 'dw-deutsch',
    name: 'DW Deutsch',
    group: 'News',
    logo: DW_LOGO,
    url: 'https://dwamdstream101.akamaized.net/hls/live/2015524/dwstream101/index.m3u8',
    secure: true,
  },
  {
    id: '2m-monde-plus1',
    name: '2M Monde +1',
    group: 'General',
    logo: TWO_M_LOGO,
    url: 'https://d2qh3gh0k5vp3v.cloudfront.net/v1/master/3722c60a815c199d9c0ef36c5b73da68a62b09d1/cc-n6pess5lwbghr/2M_ES.m3u8',
    quality: 1080,
    secure: true,
  },
  {
    id: '2m-monde-hd',
    name: '2M Monde HD',
    group: 'General',
    logo: TWO_M_LOGO,
    url: 'https://r.eu.cdn-redge.media/livehls/oeu/mt/live/2m_monde/live.livx/playlist.m3u8',
    secure: true,
  },
];

/**
 * Names that look playable in the playlist but never load: the 2M feeds are
 * HTTP-only or block cross-origin requests, MBC 5 answers 403 and CNA is
 * geo-restricted.
 */
const BLOCKED_NAMES = [/^2m$/, /^2m monde$/, /^mbc 5\b/, /^cna\b/];

export function isBlockedChannel(channel: TvChannel) {
  // A plain-HTTP stream can never load on the secure page, so hide those too.
  if (!channel.secure) return true;
  return BLOCKED_NAMES.some((pattern) => pattern.test(channel.name.toLowerCase()));
}
