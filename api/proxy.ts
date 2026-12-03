// Vercel serverless function — the production deployment runs on Vercel
// (radio-iota-nine.vercel.app), which does not execute Cloudflare Pages
// `functions/`, so this mirrors functions/api/proxy.ts for that host.
//
// It relays the HLS mirrors with the Origin/Referer they require and rewrites
// every manifest URI (absolute or relative) so segments route back through here.

import { Readable } from 'node:stream';

const ALLOWED_HOSTS = [
  'still-mouse-4f73.yusf-dara1000.workers.dev',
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
];

function isAllowedHostname(hostname: string): boolean {
  return ALLOWED_HOSTS.some((host) => hostname === host || hostname.endsWith('.' + host));
}

function isAllowedUrl(urlStr: string): boolean {
  try {
    return isAllowedHostname(new URL(urlStr).hostname);
  } catch {
    return false;
  }
}

/**
 * Some feeds only serve their segments to requests carrying their own site's
 * referrer, so pick the headers per host instead of using one for everything.
 */
const REFERRERS: Record<string, { origin: string; referer: string }> = {
  'imn-live.esite-lab.com': { origin: 'https://imn.iq', referer: 'https://imn.iq/' },
};

function browserHeaders(targetUrl: string) {
  let hostname = '';
  try {
    hostname = new URL(targetUrl).hostname.toLowerCase();
  } catch {
    // Fall through to the default referrer.
  }
  for (const [host, headers] of Object.entries(REFERRERS)) {
    if (hostname === host || hostname.endsWith('.' + host)) return headers;
  }
  return { origin: 'https://alwanlive.stream', referer: 'https://alwanlive.stream/' };
}

function proxyUrl(targetUrl: string): string {
  return `/api/proxy?url=${encodeURIComponent(targetUrl)}`;
}

function rewriteManifest(text: string, baseUrl: string): string {
  const absolute = text.replace(/\b(https?:\/\/[^\s"'<>]+)\b/g, (match) => {
    if (match.includes('/api/proxy?url=')) return match;
    return isAllowedUrl(match) ? proxyUrl(match) : match;
  });

  return absolute
    .split('\n')
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith('/api/proxy')) {
        return line;
      }
      try {
        const resolved = new URL(trimmed, baseUrl).toString();
        return isAllowedUrl(resolved) ? proxyUrl(resolved) : line;
      } catch {
        return line;
      }
    })
    .join('\n');
}

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
  'Access-Control-Allow-Headers': 'Origin, Referer, Content-Type, Range',
};

export const config = { maxDuration: 30 };

export default async function handler(req: any, res: any) {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, { ...CORS_HEADERS, 'Access-Control-Max-Age': '86400' });
    res.end();
    return;
  }

  const requestUrl = new URL(req.url || '/', `https://${req.headers?.host || 'localhost'}`);
  const targetUrl = requestUrl.searchParams.get('url');
  if (!targetUrl) {
    res.status(400).send('Missing url parameter');
    return;
  }
  if (!isAllowedUrl(targetUrl)) {
    res.status(403).send('URL not allowed');
    return;
  }

  try {
    const browser = browserHeaders(targetUrl);
    const headers: Record<string, string> = {
      Origin: browser.origin,
      Referer: browser.referer,
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      Accept: '*/*',
    };

    // A playlist is rewritten into a fresh document, so it is always fetched
    // whole: forwarding the player's byte range would hand back a partial one
    // that no player can parse. Segments keep the range so seeking works.
    const range = req.headers?.range;
    if (range && !targetUrl.includes('.m3u8')) headers.Range = String(range);

    const upstream = await fetch(targetUrl, { method: req.method === 'HEAD' ? 'HEAD' : 'GET', headers });
    const contentType = upstream.headers.get('content-type') || '';
    const isManifest =
      contentType.includes('mpegurl') || contentType.includes('m3u8') || targetUrl.includes('.m3u8');

    if (isManifest) {
      const text = await upstream.text();
      res.status(upstream.ok ? 200 : upstream.status);
      res.setHeader('Content-Type', 'application/vnd.apple.mpegurl');
      res.setHeader('Cache-Control', 'no-store');
      for (const [key, value] of Object.entries(CORS_HEADERS)) res.setHeader(key, value);
      res.send(rewriteManifest(text, targetUrl));
      return;
    }

    res.status(upstream.status);
    res.setHeader('Content-Type', contentType || 'application/octet-stream');
    for (const [key, value] of Object.entries(CORS_HEADERS)) res.setHeader(key, value);
    const length = upstream.headers.get('content-length');
    if (length) res.setHeader('Content-Length', length);
    const contentRange = upstream.headers.get('content-range');
    if (contentRange) res.setHeader('Content-Range', contentRange);
    const acceptRanges = upstream.headers.get('accept-ranges');
    if (acceptRanges) res.setHeader('Accept-Ranges', acceptRanges);

    if (!upstream.body) {
      res.end();
      return;
    }
    Readable.fromWeb(upstream.body as any).pipe(res);
  } catch (error) {
    res.status(502).send(`Proxy error: ${error}`);
  }
}
