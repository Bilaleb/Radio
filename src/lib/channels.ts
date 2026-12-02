import type { TvChannel } from './types';

/**
 * Extra channels offered on top of the iptv-org playlist.
 *
 * Every entry here was checked to answer HTTPS with an HLS manifest, allow
 * cross-origin requests from the app, and point at HTTPS media only, so hls.js
 * can play it in a browser on the secure page.
 */
export const extraChannels: TvChannel[] = [
  {
    id: 'aljazeera-arabic',
    name: 'Al Jazeera Arabic',
    group: 'News',
    url: 'https://live-hls-web-aja.getaj.net/AJA/index.m3u8',
    secure: true,
  },
  {
    id: 'aljazeera-mubasher',
    name: 'Al Jazeera Mubasher',
    group: 'News',
    url: 'https://live-hls-web-ajm.getaj.net/AJM/index.m3u8',
    secure: true,
  },
  {
    id: 'sky-news-arabia',
    name: 'Sky News Arabia',
    group: 'News',
    url: 'https://stream.skynewsarabia.com/hls/sna.m3u8',
    secure: true,
  },
  {
    id: 'dw-arabic',
    name: 'DW عربية',
    group: 'News',
    url: 'https://dwamdstream102.akamaized.net/hls/live/2015525/dwstream102/index.m3u8',
    secure: true,
  },
  {
    id: 'dw-english',
    name: 'DW English',
    group: 'News',
    url: 'https://dwamdstream103.akamaized.net/hls/live/2015526/dwstream103/index.m3u8',
    secure: true,
  },
  {
    id: 'dw-deutsch',
    name: 'DW Deutsch',
    group: 'News',
    url: 'https://dwamdstream101.akamaized.net/hls/live/2015524/dwstream101/index.m3u8',
    secure: true,
  },
];

/** Channels the playlist still lists but that do not play for us. */
const EXCLUDED_NAMES = [/^2m\b/, /^cna\b/];

export function isBlockedChannel(channel: TvChannel) {
  const name = channel.name.toLowerCase();
  return EXCLUDED_NAMES.some((pattern) => pattern.test(name));
}
