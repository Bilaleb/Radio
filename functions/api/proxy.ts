// Cloudflare Pages Function: proxy HLS stream requests to the alwanlive.stream
// mirrors with the correct Origin/Referer headers so they work from our domain.
// Also rewrites the manifest URIs so segment requests also route through here.
//
// Mirrors verified from the app's own channelServers map:
//   still-mouse-4f73.yusf-dara1000.workers.dev - answers only for
//     Origin: https://alwanlive.stream (which this function sends) and serves
//     the free BeIN feeds. It is the only mirror verified alive.
//   183.giatvcdn.com - answers with Access-Control-Allow-Origin: *, so it can
//     also be played directly without this proxy.
//   lbgo.bozztv.com, tessss, ancient-brook, maten-tv-proxy, ameditv and
//   rooter.gg are kept in the list for their occasional recoveries; most stay
//   offline, which is why each channel lists several fallback sources.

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
];

function isAllowedHostname(hostname: string): boolean {
  return ALLOWED_HOSTS.some(
    (host) => hostname === host || hostname.endsWith('.' + host),
  );
}

function isAllowedUrl(urlStr: string): boolean {
  try {
    return isAllowedHostname(new URL(urlStr).hostname);
  } catch {
    return false;
  }
}

function proxyUrl(targetUrl: string): string {
  return `/api/proxy?url=${encodeURIComponent(targetUrl)}`;
}

function rewriteManifest(text: string, baseUrl: string): string {
  // Rewrite absolute URIs, including ones inside tags such as keys and maps.
  const absolute = text.replace(
    /\b(https?:\/\/[^\s"'<>]+)\b/g,
    (match) => {
      if (match.includes('/api/proxy?url=')) return match;
      return isAllowedUrl(match) ? proxyUrl(match) : match;
    },
  );

  // Some mirrors return relative media URIs; resolve those against the stream
  // URL so the browser still loads every segment through this proxy.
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

export async function onRequest(context: any) {
  const request = context.request;
  const url = new URL(request.url);

  // Handle CORS preflight
  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
        'Access-Control-Allow-Headers': 'Origin, Referer, Content-Type, Range',
        'Access-Control-Max-Age': '86400',
      },
    });
  }

  const targetUrl = url.searchParams.get('url');
  if (!targetUrl) {
    return new Response('Missing url parameter', { status: 400 });
  }

  if (!isAllowedUrl(targetUrl)) {
    return new Response('URL not allowed', { status: 403 });
  }

  try {
    const headers: Record<string, string> = {
      'Origin': 'https://alwanlive.stream',
      'Referer': 'https://alwanlive.stream/',
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Accept': '*/*',
    };
    const range = request.headers.get('Range');
    if (range) headers['Range'] = range;

    const upstreamResponse = await fetch(targetUrl, {
      method: request.method,
      headers,
    });

    const contentType = upstreamResponse.headers.get('content-type') || '';
    const isManifest =
      contentType.includes('mpegurl') ||
      contentType.includes('m3u8') ||
      targetUrl.includes('.m3u8');

    const responseHeaders = new Headers(upstreamResponse.headers);
    responseHeaders.set('Access-Control-Allow-Origin', '*');
    responseHeaders.set('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
    responseHeaders.set('Access-Control-Allow-Headers', 'Origin, Referer, Content-Type, Range');

    if (isManifest) {
      const text = await upstreamResponse.text();
      const rewritten = rewriteManifest(text, targetUrl);
      responseHeaders.set('Content-Type', 'application/vnd.apple.mpegurl');
      return new Response(rewritten, {
        status: upstreamResponse.status,
        statusText: upstreamResponse.statusText,
        headers: responseHeaders,
      });
    }

    // For non-manifest responses (segments, keys, etc.), stream through
    return new Response(upstreamResponse.body, {
      status: upstreamResponse.status,
      statusText: upstreamResponse.statusText,
      headers: responseHeaders,
    });
  } catch (error) {
    return new Response(`Proxy error: ${error}`, { status: 502 });
  }
}
