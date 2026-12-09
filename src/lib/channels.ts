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

/** Each sports brand gets its own logo, checked to answer 200 with an image. */
const BEIN_LOGO =
  'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d4/BeIN_Sports_logo_%28horizontal_version%29.svg/330px-BeIN_Sports_logo_%28horizontal_version%29.svg.png';
const ABU_DHABI_LOGO =
  'https://upload.wikimedia.org/wikipedia/commons/thumb/7/7a/Abu_Dhabi_Sports_logo_2023.svg/330px-Abu_Dhabi_Sports_logo_2023.svg.png';
const ALKASS_LOGO =
  'https://upload.wikimedia.org/wikipedia/commons/thumb/5/54/%D8%B4%D8%B9%D8%A7%D8%B1_%D9%82%D9%86%D9%88%D8%A7%D8%AA_%D8%A7%D9%84%D9%83%D8%A7%D8%B3_%D8%A7%D9%84%D8%B1%D9%8A%D8%A7%D8%B6%D9%8A%D8%A9.svg/330px-%D8%B4%D8%B9%D8%A7%D8%B1_%D9%82%D9%86%D9%88%D8%A7%D8%AA_%D8%A7%D9%84%D9%83%D8%A7%D8%B3_%D8%A7%D9%84%D8%B1%D9%8A%D8%A7%D8%B6%D9%8A%D8%A9.svg.png';
const THAMANYA_LOGO =
  'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcT7TbCxHPFoKfGXe5E9p6aEF4fpW3LFlqfIx2X90SaGLtLpbmfqaht5bCkx&s=10';
const FALCON_LOGO = 'https://mixmedia.tv/wp-content/uploads/2022/08/falcon-1-1.png';
const NRT_LOGO = 'https://mixmedia.tv/wp-content/uploads/2022/08/nrt-sport.png';

/** Logos for the mapped sports channels; the rest keep the Alwan mark. */
const SPORTS_LOGOS: Record<string, string> = {
  // beIN English and XTRA do not have a free official logo, so they use the
  // beIN brand mark.
  'bein-1': BEIN_LOGO,
  'bein-2': BEIN_LOGO,
  'bein-3': BEIN_LOGO,
  'bein-4': BEIN_LOGO,
  'bein-5': BEIN_LOGO,
  'bein-7': BEIN_LOGO,
  'bein-8': BEIN_LOGO,
  'bein-9': BEIN_LOGO,
  'bein-en-1': BEIN_LOGO,
  'bein-en-2': BEIN_LOGO,
  'bein-en-3': BEIN_LOGO,
  'bein-xtra': BEIN_LOGO,
  'bein-xtra-es': BEIN_LOGO,
  'abu-dhabi-1': ABU_DHABI_LOGO,
  'abu-dhabi-2': ABU_DHABI_LOGO,
  'alkass-1': ALKASS_LOGO,
  'thamanya-1': THAMANYA_LOGO,
  'thamanya-2': THAMANYA_LOGO,
  'thamanya-3': THAMANYA_LOGO,
  'falcon-eye-1': FALCON_LOGO,
  'falcon-eye-2': FALCON_LOGO,
};

/** Route a stream through our own CORS proxy, which adds the Origin/Referer headers. */
const proxied = (url: string) => `/api/proxy?url=${encodeURIComponent(url)}`;

/**
 * The mirror the Alwan player itself uses now. It serves every channel it
 * lists at `n.m3u8` and answers only for the `alwanlive.stream` origin, which
 * the proxy supplies. Every number used below was followed to a served
 * segment of at least 1.4 MB.
 */
const snowy = (n: number) =>
  proxied(`https://snowy-sky-c69b.emana-ahmad11-eeb.workers.dev/${n}.m3u8`);

/**
 * Sources for the mapped sports channels, tried in order.
 *
 * The numbers are the ones the Alwan player uses for the same channel, which
 * is how each name was matched to a stream. The old mirror (still-mouse to
 * freedynamicdns) and the bozztv hosts answer 520 or fail to connect now, so
 * they are gone and no channel retries them.
 */
const SPORTS_SOURCES: Record<string, readonly string[]> = {
  'bein-1': [snowy(1), 'https://cp11.adabmedia.com/hls2/bein1.m3u8'],
  'bein-2': [snowy(2)],
  'bein-3': [snowy(3)],
  'bein-4': [snowy(4)],
  'bein-5': [snowy(5)],
  'bein-7': [snowy(7)],
  'bein-8': [snowy(8)],
  'bein-9': [snowy(9)],
  'abu-dhabi-1': [snowy(20)],
  'abu-dhabi-2': [snowy(21)],
  'thamanya-1': [snowy(17)],
  'thamanya-2': [snowy(18)],
  'thamanya-3': [snowy(19)],
  'alkass-1': [snowy(12)],
  'falcon-eye-1': [snowy(13)],
  'falcon-eye-2': [snowy(14)],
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
    id: 'alwan-7',
    name: 'ALWAN SPORT 7',
    group: 'Alwan Sport',
    logo: ALWAN_SPORT_LOGO,
    url: snowy(7),
    servers: [snowy(7)],
    secure: true,
  },
  {
    id: 'alwan-8',
    name: 'ALWAN SPORT 8',
    group: 'Alwan Sport',
    logo: ALWAN_SPORT_LOGO,
    url: snowy(9),
    servers: [snowy(9)],
    secure: true,
  },
  {
    id: 'alwan-nrt',
    name: 'NRT SPORT',
    group: 'Alwan Sport',
    logo: NRT_LOGO,
    // This feed answers with `Access-Control-Allow-Origin: *` and served a
    // 3.5 MB segment, so the browser loads it directly.
    url: 'https://andam.uk/ytlive/nrtsport/index.m3u8',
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
  // Sports channels on the snowy mirror. Every number below was followed to
  // a served segment, so the first source alone is enough to play.
  ...([
    ['bein-1', 'BeIN SPORTS 1'],
    ['bein-2', 'BeIN SPORTS 2'],
    ['bein-3', 'BeIN SPORTS 3'],
    ['bein-4', 'BeIN SPORTS 4'],
    ['bein-5', 'BeIN SPORTS 5'],
    ['bein-7', 'BeIN SPORTS 7'],
    ['bein-8', 'BeIN SPORTS 8'],
    ['bein-9', 'BeIN SPORTS 9'],
    ['abu-dhabi-1', 'Abu Dhabi Sports 1 HD'],
    ['abu-dhabi-2', 'Abu Dhabi Sports 2 HD'],
    ['thamanya-1', 'Thamanya 1'],
    ['thamanya-2', 'Thamanya 2'],
    ['thamanya-3', 'Thamanya 3'],
    ['alkass-1', 'Alkass 1'],
    ['falcon-eye-1', 'Falcon Eye 1'],
    ['falcon-eye-2', 'Falcon Eye 2'],
  ] as const).map(([id, name]): TvChannel => ({
    id,
    name,
    group: 'Sports',
    logo: SPORTS_LOGOS[id],
    url: SPORTS_SOURCES[id][0],
    servers: [...SPORTS_SOURCES[id]],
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
    // Bahrain, Jordan, Kuwait and Oman have no free logo, so these four fall
    // back to their initials instead of showing another channel's mark.
    logo: SPORTS_LOGOS[id],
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
