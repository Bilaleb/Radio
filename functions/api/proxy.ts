// Cloudflare Pages Function: proxy HLS stream requests to alwanlive.stream proxies
// with the correct Origin/Referer headers so they work from our domain.
// Also rewrites manifest URLs so segment requests also route through the proxy.
//
// Proxy worker reliability status (from testing):
//   still-mouse-4f73.yusf-dara1000.workers.dev - VERIFIED WORKING ✅
//     - AVA SPORT (200 with CORS)
//     - AVA SPORT test variants (200)
//     - Iraqia Sport HD (200)
//   lbgo.bozztv.com - UNRELIABLE ❌ (502 connection refused)
//   ancient-brook-4c40 - UNRELIABLE ❌ (404 not found)
//   maten-tv-proxy.matenarif2 - UNRELIABLE ❌ (404 not found)
//   ameditv.ai.studio - UNRELIABLE ❌ (403 rejected)
//   tessss.yusf-dara1000 - UNRELIABLE ❌ (403 even with Origin)
//   rooter.gg, streams.rooter.gg - UNRELIABLE ❌ (404)
//   183.giatvcdn.com - DIRECT (200, no proxy needed)
//
// The still-mouse-4f73 worker is the most reliable upstream. Other workers
// may intermittently work but are controlled by third-party operators.

const PRIMARY_PROXY = 'still-mouse-4f73.yusf-dara1000.workers.dev';
const FALLBACK_PROXIES = [
  'tessss.yusf-dara1000.workers.dev',
  'ancient-brook-4c40.jegr-jafr123.workers.dev',
  'maten-tv-proxy.matenarif2.workers.dev',
  'ameditv.ai.studio',
  'lbgo.bozztv.com',
];

const DIRECT_DOMAINS = [
  '183.giatvcdn.com',
];

// Check if a URL points to an allowed upstream proxy or direct domain
function isAllowedHostname(hostname: string): boolean {
  if (hostname === PRIMARY_PROXY) return true;
  if (FALLBACK_PROXIES.some(fallback => hostname === fallback || hostname.endsWith('.' + fallback))) return true;
  if (DIRECT_DOMAINS.some(direct => hostname === direct || hostname.endsWith('.' + direct))) return true;
  return false;
}

// Build a proxy URL for a given upstream target
function buildProxyUrl(targetUrl: string): string {
  const encoded = encodeURIComponent(targetUrl);
  return `/api/proxy?url=${encoded}`;
}

// Rewrite absolute URLs in an HLS manifest to go through our proxy
function rewriteManifest(text: string, baseUrl: string): string {
  return text.replace(
    /(https?:\\/\\/[^\\s"'>]+)/g,
    (match: string) => {
      // Don't rewrite if already goes through our proxy
      if (match.includes('/api/proxy?url=')) return match;

      try {
        const url = new URL(match);
        // Rewrite any allowed upstream hostname to go through primary proxy
        if (isAllowedHostname(url.hostname)) {
          return buildProxyUrl(match);
        }
        // Keep direct giatvcdn URLs as-is (they work without proxy)
        if (url.hostname === '183.giatvcdn.com') return match;
      } catch {
        // If we can't parse the URL, keep it as-is
      }
      return match;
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

  try {
    // Parse the target URL to determine which proxy to use
    const parsed = new URL(targetUrl);
    const hostname = parsed.hostname;

    // Determine which proxy to use: primary first, then fallbacks
    let proxyHostname = PRIMARY_PROXY;
    if (!isAllowedHostname(hostname)) {
      // Not a directly allowed host - try fallbacks
      proxyHostname = FALLBACK_PROXIES[0]; // primary fallback
    } else if (hostname === '183.giatvcdn.com') {
      // Direct domain - use without proxy (no Origin/Referer needed)
      proxyHostname = null; // null means "direct"
    } else {
      // Already an allowed host, use primary proxy
      proxyHostname = PRIMARY_PROXY;
    }

    // Build the actual upstream URL to fetch
    let upstreamUrl: string;
    if (proxyHostname === null) {
      // Direct fetch - no proxy needed
      upstreamUrl = targetUrl;
    } else {
      // Build proxy URL for the target
      // If target is already a proxy worker URL, use it directly;
      // otherwise route through primary proxy
      if (isAllowedHostname(hostname) && hostname !== PRIMARY_PROXY) {
        // This is a fallback proxy - route through primary
        upstreamUrl = `https://${PRIMARY_PROXY}/?url=${encodeURIComponent(targetUrl)}`;
      } else {
        // Primary proxy routes to the target
        upstreamUrl = `https://${PRIMARY_PROXY}/?url=${encodeURIComponent(targetUrl)}`;
      }
    }

    // Fetch from the upstream with correct headers
    const upstreamResponse = await fetch(upstreamUrl, {
      method: request.method,
      headers: {
        'Origin': 'https://alwanlive.stream',
        'Referer': 'https://alwanlive.stream/',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': '*/*',
        'Range': request.headers.get('Range') || '',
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
    console.error('Proxy error:', error);
    return new Response(`Proxy error: ${error}`, { status: 502 });
  }
}