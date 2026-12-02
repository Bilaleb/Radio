// Cloudflare Pages Function: proxy HLS stream requests to alwanlive.stream proxies
// with the correct Origin/Referer headers so they work from our domain.
// Also rewrites manifest URLs so segment requests also go through the proxy.

const ALLOWED_HOSTS = [
  'still-mouse-4f73.yusf-dara1000.workers.dev',
  'tessss.yusf-dara1000.workers.dev',
  'ancient-brook-4c40.jegr-jafr123.workers.dev',
  'maten-tv-proxy.matenarif2.workers.dev',
  'ameditv.ai.studio',
  'lbgo.bozztv.com',
  '183.giatvcdn.com',
  'streams.rooter.gg',
  'prod-fastly-us-west-2.video.pscp.tv',
];

function isAllowedUrl(urlStr: string): boolean {
  try {
    const url = new URL(urlStr);
    return ALLOWED_HOSTS.some(
      (host) => url.hostname === host || url.hostname.endsWith('.' + host),
    );
  } catch {
    return false;
  }
}

function proxyUrl(targetUrl: string): string {
  return `/api/proxy?url=${encodeURIComponent(targetUrl)}`;
}

function rewriteManifest(text: string, baseUrl: string): string {
  // Rewrite absolute URLs in the manifest to go through our proxy
  return text.replace(
    /(https?:\/\/[^\s"'>]+)/g,
    (match) => {
      if (match.includes('/api/proxy?url=')) return match;
      if (!isAllowedUrl(match)) return match;
      return proxyUrl(match);
    },
  );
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
    const upstreamResponse = await fetch(targetUrl, {
      method: request.method,
      headers: {
        'Origin': 'https://alwanlive.stream',
        'Referer': 'https://alwanlive.stream/',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': '*/*',
      },
    });

    const contentType = upstreamResponse.headers.get('content-type') || '';
    const isManifest = contentType.includes('mpegurl') || contentType.includes('m3u8') || targetUrl.includes('.m3u8');

    // Clone the response and add CORS headers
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
