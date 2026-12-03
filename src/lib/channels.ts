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

export const alwanChannels: TvChannel[] = [
  {
    id: 'alwan-1',
    name: 'ALWAN SPORT 1',
    group: 'Alwan Sport',
    logo: ALWAN_SPORT_LOGO,
    url: 'https://183.giatvcdn.com/giatv/giatv-yusfstorea2/yusfstorea2/chunks.m3u8',
    servers: [
      'https://183.giatvcdn.com/giatv/giatv-yusfstorea2/yusfstorea2/chunks.m3u8',
      mirror(BEIN(1)),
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
    url: mirror(BEIN(2)),
    servers: [
      mirror(BEIN(2)),
      proxied('https://df11.mp4.ir/video/2026/11/321750-569311593/m3u8/360p/out.m3u8'),
      proxied('https://lbgo.bozztv.com/ssh101/ssh101/avasport123/chunks.m3u8'),
      proxied('https://ameditv.ai.studio/api/proxy?url=https://blcco.linkip.org/live/3460_.m3u8'),
      proxied('https://lbgo.bozztv.com/ssh101/ssh101/alwan6websitealwanlive6/chunks.m3u8'),
    ],
    secure: true,
  },
  {
    id: 'alwan-3',
    name: 'ALWAN SPORT 3',
    group: 'Alwan Sport',
    logo: ALWAN_SPORT_LOGO,
    url: mirror(BEIN(3)),
    servers: [
      mirror(BEIN(3)),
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
    url: mirror(BEIN(4)),
    servers: [
      mirror(BEIN(4)),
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
    url: mirror(BEIN(5)),
    servers: [
      mirror(BEIN(5)),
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
      mirror(BEIN(6)),
      proxied('https://nawxxxxxxxxxxxxxxxxxxxx.yusf-dara1000.workers.dev/falcone1/index.m3u8'),
      proxied('https://lbgo.bozztv.com/ssh101/ssh101/alwan6websitealwanlive6/chunks.m3u8'),
      proxied('https://hidden-water-bf2b.emana-ahmad11-eeb.workers.dev/playlist.m3u8?url=https://ok.ru/video/17384839782073'),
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
      proxied('https://nawxxxxxxxxxxxxxxxxxxxx.yusf-dara1000.workers.dev/falcone1/index.m3u8'),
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
    url: feed(path),
    servers: [feed(path)],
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
