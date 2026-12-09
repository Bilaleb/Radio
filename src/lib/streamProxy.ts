/**
 * The one place that decides what a proxy may fetch.
 *
 * Both Vercel functions (api/) and the dev server middleware in
 * vite.config.ts import this module, so the allowlist can never drift
 * between what ships and what runs locally. scripts/check-streams.mjs
 * fails the build when a channel points somewhere that is missing here.
 */

export type Referrer = { origin: string; referer: string };

/** Hosts the TV proxy may relay. Every channel source must be listed. */
export const ALLOWED_HOSTS = [
  'still-mouse-4f73.yusf-dara1000.workers.dev',
  // The Alwan player's current mirror. It answers only for its own origin,
  // which the proxy supplies.
  'snowy-sky-c69b.emana-ahmad11-eeb.workers.dev',
  'tessss.yusf-dara1000.workers.dev',
  'ancient-brook-4c40.jegr-jafr123.workers.dev',
  'maten-tv-proxy.matenarif2.workers.dev',
  'ameditv.ai.studio',
  'lbgo.bozztv.com',
  '183.bozztv.com',
  '183.giatvcdn.com',
  'streams.rooter.gg',
  'prod-fastly-us-west-2.video.pscp.tv',
  'df11.mp4.ir',
  'dzfwdsyttejhrryw4t.freedynamicdns.net',
  'imn-live.esite-lab.com',
  // beIN Sports English 1-3 are plain-HTTP feeds on this host, so the proxy
  // carries them to the secure page.
  '27.124.71.27',
  'bein-xtra-bein.amagi.tv',
  'dc1644a9jazgj.cloudfront.net',
];

/** Hosts the radio stream relay may fetch (the HTTP-only stations). */
export const RADIO_HOSTS = [
  'broadcast.ice.infomaniak.ch',
  'medradio.ice.infomaniak.ch',
  'onlyrai.ice.infomaniak.ch',
  'stream.zeno.fm',
  'beldifm.hf.ma',
  '109.169.15.21',
];

/**
 * Some feeds only serve their segments to requests carrying their own
 * site's referrer, so the headers are picked per host.
 */
const REFERRERS: Record<string, Referrer> = {
  'imn-live.esite-lab.com': { origin: 'https://imn.iq', referer: 'https://imn.iq/' },
};

const DEFAULT_REFERRER: Referrer = {
  origin: 'https://alwanlive.stream',
  referer: 'https://alwanlive.stream/',
};

function hostOf(urlStr: string): string | null {
  try {
    return new URL(urlStr).hostname.toLowerCase();
  } catch {
    return null;
  }
}

function matches(hostname: string, hosts: readonly string[]) {
  return hosts.some((host) => hostname === host || hostname.endsWith('.' + host));
}

export function isAllowedHostname(hostname: string) {
  return matches(hostname.toLowerCase(), ALLOWED_HOSTS);
}

export function isAllowedUrl(urlStr: string): boolean {
  const host = hostOf(urlStr);
  return host ? matches(host, ALLOWED_HOSTS) : false;
}

export function isAllowedRadioUrl(urlStr: string): boolean {
  const host = hostOf(urlStr);
  return host ? matches(host, RADIO_HOSTS) : false;
}

export function browserHeaders(targetUrl: string): Referrer {
  const hostname = hostOf(targetUrl) ?? '';
  for (const [host, headers] of Object.entries(REFERRERS)) {
    if (hostname === host || hostname.endsWith('.' + host)) return headers;
  }
  return DEFAULT_REFERRER;
}

export function proxyUrl(targetUrl: string): string {
  return `/api/proxy?url=${encodeURIComponent(targetUrl)}`;
}

/** For playlists the viewer pasted: any public host, still rewritten. */
export function customProxyUrl(targetUrl: string): string {
  return `/api/custom?url=${encodeURIComponent(targetUrl)}`;
}

export function radioProxyUrl(targetUrl: string): string {
  return `/api/radio?url=${encodeURIComponent(targetUrl)}`;
}

const PRIVATE_HOST =
  /^(localhost|127\.|10\.|192\.168\.|169\.254\.|0\.|\[?::1\]?$|.*\.local$)/i;

/**
 * The custom playlist proxy is open to any host, so it refuses what a
 * server must never be asked to fetch: non-HTTP schemes and private
 * and loopback addresses.
 */
export function isPublicHttpUrl(urlStr: string): boolean {
  try {
    const url = new URL(urlStr);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return false;
    const host = url.hostname.toLowerCase();
    if (PRIVATE_HOST.test(host)) return false;
    return !/^172\.(1[6-9]|2\d|3[01])\./.test(host);
  } catch {
    return false;
  }
}

/** A nested mirror hands out playlists whose relative URIs belong to the inner feed. */
function documentBase(baseUrl: string): string {
  try {
    const inner = new URL(baseUrl).searchParams.get('url');
    if (inner && isPublicHttpUrl(inner)) return inner;
  } catch {
    // Not a proxy-shaped URL; resolve against it as it is.
  }
  return baseUrl;
}

export function rewriteManifest(text: string, baseUrl: string): string {
  // Rewrite absolute URIs, including ones inside tags such as keys and maps.
  const absolute = text.replace(/\b(https?:\/\/[^\s"'<>]+)\b/g, (match) => {
    if (match.includes('/api/proxy?url=')) return match;
    return isAllowedUrl(match) ? proxyUrl(match) : match;
  });

  // Some mirrors return relative media URIs; resolve those against the feed
  // the playlist actually belongs to so every segment loads through here.
  const base = documentBase(baseUrl);
  return absolute
    .split('\n')
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith('/api/proxy')) {
        return line;
      }
      try {
        const resolved = new URL(trimmed, base).toString();
        return isAllowedUrl(resolved) ? proxyUrl(resolved) : line;
      } catch {
        return line;
      }
    })
    .join('\n');
}

/**
 * A pasted playlist can live anywhere, so every URI it lists is routed
 * through the custom proxy instead of only the allowlisted ones.
 */
export function rewriteCustomManifest(text: string, baseUrl: string): string {
  const absolute = text.replace(/\b(https?:\/\/[^\s"'<>]+)\b/g, (match) => {
    if (match.includes('/api/custom?url=')) return match;
    return isPublicHttpUrl(match) ? customProxyUrl(match) : match;
  });

  const base = documentBase(baseUrl);
  return absolute
    .split('\n')
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith('/api/custom')) {
        return line;
      }
      try {
        const resolved = new URL(trimmed, base).toString();
        return isPublicHttpUrl(resolved) ? customProxyUrl(resolved) : line;
      } catch {
        return line;
      }
    })
    .join('\n');
}

/**
 * Browsers send Referer/Origin when the app fetches a stream; native
 * players (iOS Safari, most televisions) send neither. A request that
 * names a different site in those headers is someone else's page reusing
 * this proxy, so it is refused.
 */
export function isForeignClient(args: {
  referer?: string;
  origin?: string;
  host?: string;
}): boolean {
  const self = (args.host ?? '').split(':')[0].toLowerCase();
  const raw = args.referer || args.origin;
  if (!self || !raw) return false;
  try {
    const referring = new URL(raw).hostname.toLowerCase();
    return referring !== self && !referring.endsWith('.' + self);
  } catch {
    return false;
  }
}
