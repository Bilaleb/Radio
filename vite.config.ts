import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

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
  return '/api/proxy?url=' + encodeURIComponent(targetUrl);
}

function rewriteManifest(text: string, baseUrl: string): string {
  // Rewrite absolute URIs, including ones inside tags such as keys and maps.
  const absolute = text.replace(
    /\b(https?:\/\/[^\s"'<>]+)\b/g,
    (match: string) => {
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

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'alwan-proxy-dev',
      configureServer(server) {
        server.middlewares.use('/api/proxy', async (req: any, res: any) => {
          const url = new URL(req.url || '', 'http://localhost');
          const targetUrl = url.searchParams.get('url');
          if (!targetUrl) {
            res.statusCode = 400;
            res.end('Missing url parameter');
            return;
          }
          if (!isAllowedUrl(targetUrl)) {
            res.statusCode = 403;
            res.end('URL not allowed');
            return;
          }
          try {
            const browser = browserHeaders(targetUrl);
            const headers: Record<string, string> = {
              'Origin': browser.origin,
              'Referer': browser.referer,
              'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
              'Accept': '*/*',
            };
            // Playlists are fetched whole and rewritten, so their range is not
            // forwarded; segments keep it so seeking works.
            if (req.headers['range'] && !String(targetUrl).includes('.m3u8')) {
              headers['Range'] = String(req.headers['range']);
            }

            const upstream = await fetch(targetUrl, {
              method: req.method || 'GET',
              headers,
            });
            res.setHeader('Access-Control-Allow-Origin', '*');
            const contentType = upstream.headers.get('content-type') || '';
            if (contentType.includes('mpegurl') || contentType.includes('m3u8')) {
              res.statusCode = upstream.ok ? 200 : upstream.status;
              res.setHeader('Content-Type', 'application/vnd.apple.mpegurl');
              const text = await upstream.text();
              res.end(rewriteManifest(text, targetUrl));
            } else {
              res.statusCode = upstream.status;
              res.setHeader('Content-Type', contentType || 'application/octet-stream');
              const body = await upstream.arrayBuffer();
              res.end(new Uint8Array(body));
            }
          } catch (err) {
            res.statusCode = 502;
            res.end(`Proxy error: ${err}`);
          }
        });
      },
    },
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Televasty — Moroccan TV & Radio',
        short_name: 'Televasty',
        description:
          'Watch Moroccan TV channels and listen to Moroccan radio stations, live.',
        lang: 'en',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'any',
        background_color: '#080b0f',
        theme_color: '#080b0f',
        categories: ['entertainment', 'music', 'news'],
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: '/icons/maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
        shortcuts: [
          {
            name: 'Radio stations',
            short_name: 'Radio',
            url: '/?tab=radio',
            icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }],
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/[a-z0-9]+\.api\.radio-browser\.info\//,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'televasty-radio-api',
              networkTimeoutSeconds: 8,
              expiration: { maxEntries: 8, maxAgeSeconds: 60 * 60 * 24 * 7 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            urlPattern: /^https:\/\/iptv-org\.github\.io\/iptv\/countries\/ma\.m3u$/,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'televasty-tv-playlist',
              networkTimeoutSeconds: 8,
              expiration: { maxEntries: 4, maxAgeSeconds: 60 * 60 * 24 * 7 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            urlPattern: /^https:\/\/i\.imgur\.com\//,
            handler: 'CacheFirst',
            options: {
              cacheName: 'televasty-logos',
              expiration: { maxEntries: 300, maxAgeSeconds: 60 * 60 * 24 * 30 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
  server: {
    host: '0.0.0.0',
    port: 3000,
    strictPort: true,
  },
  preview: {
    host: '0.0.0.0',
    port: 3000,
  },
});
