// Vercel serverless function — relays the radio stations that only publish
// an http:// stream. A secure page cannot play those directly, and guessing
// the https:// form only worked for five of the seven such stations, so the
// player asks for them through here instead: same-origin, no mixed content,
// and no CORS requirement from the station.
//
// Only the hosts the Moroccan directory actually returns over HTTP are
// relayed, so this is not a general-purpose open proxy.

import { Readable } from 'node:stream';
import {
  browserHeaders,
  isAllowedRadioUrl,
  isForeignClient,
} from '../src/lib/streamProxy.js';

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
  'Access-Control-Allow-Headers': 'Origin, Referer, Content-Type, Range',
};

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
  if (!isAllowedRadioUrl(targetUrl)) {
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
    const range = req.headers?.range;
    if (range) headers.Range = String(range);

    const upstream = await fetch(targetUrl, {
      method: req.method === 'HEAD' ? 'HEAD' : 'GET',
      headers,
    });
    if (!upstream.ok) {
      console.error(`[radio] ${upstream.status} from ${new URL(targetUrl).hostname}`);
    }

    res.status(upstream.status);
    res.setHeader(
      'Content-Type',
      upstream.headers.get('content-type') || 'audio/mpeg',
    );
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Accept-Ranges', 'none');
    for (const [key, value] of Object.entries(CORS_HEADERS)) res.setHeader(key, value);

    if (!upstream.body) {
      res.end();
      return;
    }
    Readable.fromWeb(upstream.body as any).pipe(res);
  } catch (error) {
    console.error(`[radio] failed ${String(error)}`);
    res.status(502).send(`Proxy error: ${error}`);
  }
}
