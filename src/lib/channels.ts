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

/**
 * Alwan Sport channels from alwanlive.stream that work without a proxy
 * (direct giatvcdn.com URLs; other streams require Origin from alwanlive.stream
 * and are blocked by CORS from our domain).
 *
 * Verified working (200, no headers required):
 *   - 183.giatvcdn.com/giatv/giatv-yusfstorea2/yusfstorea2/chunks.m3u8
 *
 * Verified NOT working from our domain (require Origin: https://alwanlive.stream):
 *   - still-mouse proxy workers (403 CORS)
 *   - ancient-brook periscope proxies (403 CORS)
 *   - ameditv api/proxy (403 CORS)
 *   - lbgo.bozztv.com ssh101 feeds (connection refused)
 */
const ALWAN_SPORT_LOGO = 'https://i.postimg.cc/2S324ZJM/photo-2026-11-25-16-50-49.jpg';

export const alwanChannels: TvChannel[] = [
  {
    id: 'alwan-1',
    name: 'ALWAN SPORT 1',
    group: 'Alwan Sport',
    logo: ALWAN_SPORT_LOGO,
    url: 'https://183.giatvcdn.com/giatv/giatv-yusfstorea2/yusfstorea2/chunks.m3u8',
    secure: true,
  },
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
  // 2M's other sources are HTTP-only or refuse cross-origin requests; these
  // two are the feeds that actually play in a browser.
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
const BLOCKED_NAMES = [/^2m$/, /^2m monde$/, /^mbc 5\\b/, /^cna\\b/];

export function isBlockedChannel(channel: TvChannel) {
  // A plain-HTTP stream can never load on the secure page, so hide those too.
  if (!channel.secure) return true;
  return BLOCKED_NAMES.some((pattern) => pattern.test(channel.name.toLowerCase()));
}
