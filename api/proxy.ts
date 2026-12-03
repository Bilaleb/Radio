// Vercel serverless function — the production deployment runs on Vercel
// (radio-iota-nine.vercel.app), and this function is the only proxy it runs.
//
// It relays the HLS mirrors with the Origin/Referer they require and rewrites
// every manifest URI (absolute or relative) so segments route back through here.
// The allowlist and rewriting live in src/lib/streamProxy.ts, which the dev
// server also imports, so a channel can never work locally and fail in
// production because only one of the two lists was updated.

import { Readable } from 'node:stream';
import {
  browserHeaders,
  isAllowedUrl,
  isForeignClient,
  proxyUrl,
  rewriteManifest,
} from '../src/lib/streamProxy.js';

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
  'Access-Control-Allow-Headers': 'Origin, Referer, Content-Type, Range',
};

/** Segment names are unique per live window, so they can be cached briefly. */
const SEGMENT_CACHE = 'public, max-age=15, s-maxage=15, immutable';

export const config = { maxDuration: 60 };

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
  if (
    isForeignClient({
      referer: req.headers?.referer,
      origin: req.headers?.origin,
      host: req.headers?.host,
    })
  ) {
    res.status(403).send('This proxy only serves televasty');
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

    const upstream = await fetch(targetUrl, {
      method: req.method === 'HEAD' ? 'HEAD' : 'GET',
      headers,
    });
    if (!upstream.ok) {
      console.error(`[proxy] ${upstream.status} from ${new URL(targetUrl).hostname}`);
    }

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
    res.setHeader('Cache-Control', upstream.ok ? SEGMENT_CACHE : 'no-store');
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
    console.error(`[proxy] failed ${String(error)}`);
    res.status(502).send(`Proxy error: ${error}`);
  }
}
