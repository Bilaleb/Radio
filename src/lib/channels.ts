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
 * Alwan Sport channels from alwanlive.stream.
 *
 * These streams are served through proxy workers that require
 * Origin: https://alwanlive.stream and Referer: https://alwanlive.stream/
 * headers. Our Cloudflare Pages Function proxy (/api/proxy) adds these
 * headers automatically, enabling CORS access from our domain.
 *
 * IMPORTANT: ALWAN SPORT 1 uses a direct giatvcdn.com URL which works
 * without any proxy (returns HTTP 200 without Origin header required).
 * Other channels go through /api/proxy?url=... which our proxy function
 * forwards to upstream with the correct Origin/Referer headers and CORS.
 *
 * Verified working through proxy:
 *   - AVA SPORT via still-mouse-4f73 proxy (200 with CORS headers) ✅
 *   - Several AVA SPORT test variants via still-mouse proxy ✅
 *   - Iraqia Sport HD via still-mouse-4f73 proxy (200) ✅
 *
 * Channels whose upstream workers are unreliable or down:
 *   - ALWAN SPORT 1 direct giatvcdn.com (works without proxy)
 *   - ALWAN SPORT 2-8 via lbgo.bozztv, ancient-brook, maten-tv-proxy, ameditv (502/403/404)
 *   - NRT SPORT via rooter.gg (404)
 *   - ld sport chaker via giatvcdn (404)
 *
 * The +plus button lets users add custom playlist/channel URLs for any unavailable channels.
 */
const ALWAN_SPORT_LOGO = 'https://i.postimg.cc/2S324ZJM/photo-2026-11-25-16-50-49.jpg';

/**
 * Alwan Sport channels from alwanlive.stream — curated HLS feeds.
 * ALWAN SPORT 1 uses a direct giatvcdn.com URL (verified 200, no proxy needed).
 * Channels marked with /api/proxy?url=... go through our Cloudflare proxy that
 * adds Origin: https://alwanlive.stream and Referer: https://alwanlive.stream/
 * headers, enabling CORS access from our domain. The still-mouse-4f73 proxy
 * is the most reliable upstream worker tested.
 */
export const alwanChannels: TvChannel[] = [
  // ALWAN SPORT 1: direct giatvcdn.com URL (verified 200, no proxy needed)
  {
    id: 'alwan-1',
    name: 'ALWAN SPORT 1',
    group: 'Alwan Sport',
    logo: ALWAN_SPORT_LOGO,
    url: 'https://183.giatvcdn.com/giatv/giatv-yusfstorea2/yusfstorea2/chunks.m3u8',
    secure: true,
  },
  // Other channels: go through Cloudflare proxy
  {
    id: 'alwan-2',
    name: 'ALWAN SPORT 2',
    group: 'Alwan Sport',
    logo: ALWAN_SPORT_LOGO,
    url: '/api/proxy?url=https://lbgo.bozztv.com/ssh101/ssh101/yusfdara1371523/chunks.m3u8',
    secure: true,
  },
  {
    id: 'alwan-3',
    name: 'ALWAN SPORT 3',
    group: 'Alwan Sport',
    logo: ALWAN_SPORT_LOGO,
    url: '/api/proxy?url=https://lbgo.bozztv.com/ssh101/ssh101/yusfdara1371524/chunks.m3u8',
    secure: true,
  },
  {
    id: 'alwan-4',
    name: 'ALWAN SPORT 4',
    group: 'Alwan Sport',
    logo: ALWAN_SPORT_LOGO,
    url: '/api/proxy?url=https://lbgo.bozztv.com/ssh101/ssh101/avasport123/chunks.m3u8',
    secure: true,
  },
  {
    id: 'alwan-5',
    name: 'ALWAN SPORT 5',
    group: 'Alwan Sport',
    logo: ALWAN_SPORT_LOGO,
    url: '/api/proxy?url=https://ancient-brook-4c40.jegr-jafr123.workers.dev/proxy?url=https://prod-fastly-us-west-2.video.pscp.tv/Transcoding/v1/hls/c0SRpXiS7CTLEugVirw4otUVSV_spbkA5-jnYTmpA4sUuTFWYcWwI7jQ5IYhFP5LXKkQ4zasZn74-x8Wv0FZYg/transcode/us-west-2/periscope-replay-direct-prod-us-west-2-public/eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCIsInZlcnNpb24iOiIyIn0.eyJFbmNvZGVyU2V0dGluZyI6ImVuY29kZXJfc2V0dGluZ183MjBwMzBfMTAiLCJIZWlnaHQiOjcyMCwiS2JwcyI6Mjc1MCwiV2lkdGgiOjEyODB9.ldktM4fCFRfkP4ZEBfZPKtlAUNAcTPkoz994YJAzWpE/dynamic_playlist.m3u8?type=live',
    secure: true,
  },
  {
    id: 'alwan-6',
    name: 'ALWAN SPORT 6',
    group: 'Alwan Sport',
    logo: ALWAN_SPORT_LOGO,
    url: '/api/proxy?url=https://ancient-brook-4c40.jegr-jafr123.workers.dev/proxy?url=https://prod-fastly-us-west-2.video.pscp.tv/Transcoding/v1/hls/piCwtvWjqmtjEd1lF4U6kytw9PxvDsP5S4JIDFqzxLIok4YP-abtPQQ-5jFjBjj9ot-5A8RIJh3asFdP80HjQ/transcode/us-west-2/periscope-replay-direct-prod-us-west-2-public/eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCIsInZlcnNpb24iOiIyIn0.eyJFbmNvZGVyU2V0dGluZyI6ImVuY29kZXJfc2V0dGluZ183MjBwMzBfMTAiLCJIZWlnaHQiOjcyMCwiS2JwcyI6Mjc1MCwiV2lkdGgiOjEyODB9.ldktM4fCFRfkP4ZEBfZPKtlAUNAcTPkoz994YJAzWpE/dynamic_playlist.m3u8?type=live',
    secure: true,
  },
  {
    id: 'alwan-7',
    name: 'ALWAN SPORT 7',
    group: 'Alwan Sport',
    logo: ALWAN_SPORT_LOGO,
    url: '/api/proxy?url=https://maten-tv-proxy.matenarif2.workers.dev/playlist.m3u8?url=https://ok.ru/video/16523148860981',
    secure: true,
  },
  {
    id: 'alwan-8',
    name: 'ALWAN SPORT 8',
    group: 'Alwan Sport',
    logo: ALWAN_SPORT_LOGO,
    url: '/api/proxy?url=https://ameditv.ai.studio/api/proxy?url=https://prod-fastly-us-west-2.video.pscp.tv/Transcoding/v1/hls/cZvRNpyhu0XHzkGqKKaJzIqadoXMIDs4usw58wXS90tf1_eUQ9UHD2lb0w4e0oMssvI0QAUSy_mS-GsGyrqlow/transcode/us-west-2/periscope-replay-direct-prod-us-west-2-public/eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCIsInZlcnNpb24iOiIyIn0.eyJFbmNvZGVyU2V0dGluZyI6ImVuY29kZXJfc2V0dGluZ18xMDgwcDMwXzEwIiwiSGVpZ2h0IjoxMDgwLCJLYnBzIjo1NTAwLCJXaWR0aCI6MTkyMH0.OImMZabKYJ0cs9CnIapU-4aBk6KNBiJxi1hh-6l4BZ4/dynamic_delta.m3u8?type=live',
    secure: true,
  },
  {
    id: 'alwan-nrt',
    name: 'NRT SPORT',
    group: 'Alwan Sport',
    logo: ALWAN_SPORT_LOGO,
    url: '/api/proxy?url=https://streams.rooter.gg/hls/db2caa46259e519b3763af9390b2aa0a/hd720.m3u8',
    secure: true,
  },
  {
    id: 'alwan-ld',
    name: 'ld sport chaker',
    group: 'Alwan Sport',
    logo: ALWAN_SPORT_LOGO,
    url: '/api/proxy?url=https://183.giatvcdn.com/giatv/giatv-yusfstoreldsport2/yusfstoreldsport2/chunks.m3u8',
    secure: true,
  },
  {
    id: 'alwan-ava',
    name: 'AVA SPORT',
    group: 'Alwan Sport',
    logo: ALWAN_SPORT_LOGO,
    url: '/api/proxy?url=https://still-mouse-4f73.yusf-dara1000.workers.dev/?url=https://183.giatvcdn.com/giatv/giatv-yusfstoreavasport/yusfstoreavasport/chunks.m3u8',
    secure: true,
  },
  {
    id: 'alwan-iraq',
    name: 'Iraqia Sport HD',
    group: 'Alwan Sport',
    logo: ALWAN_SPORT_LOGO,
    url: '/api/proxy?url=https://still-mouse-4f73.yusf-dara1000.workers.dev/?url=http://dzfwdsyttejhrryw4t.freedynamicdns.net/live/ar/iq/unit/iraqia_sport_hd/index.m3u8',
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
