import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import {
  browserHeaders,
  isAllowedRadioUrl,
  isAllowedUrl,
  isForeignClient,
  isPublicHttpUrl,
  rewriteCustomManifest,
  rewriteManifest,
} from './src/lib/streamProxy';

type Guard = (url: string) => boolean;
type Rewriter = (text: string, baseUrl: string) => string;

/** Shows the same rewrites and headers as the deployed function it mirrors. */
function devProxy(allowed: Guard, rewrite: Rewriter = rewriteManifest) {
  return (req: any, res: any) => {
    const url = new URL(req.url || '', 'http://localhost');
    const targetUrl = url.searchParams.get('url');
    if (!targetUrl) {
      res.statusCode = 400;
      res.end('Missing url parameter');
      return;
    }
    if (!allowed(targetUrl)) {
      res.statusCode = 403;
      res.end('URL not allowed');
      return;
    }
    if (
      isForeignClient({
        referer: req.headers?.referer,
        origin: req.headers?.origin,
        host: req.headers?.host,
      })
    ) {
      res.statusCode = 403;
      res.end('This proxy only serves televasty');
      return;
    }

    void (async () => {
      try {
        const browser = browserHeaders(targetUrl);
        const headers: Record<string, string> = {
          Origin: browser.origin,
          Referer: browser.referer,
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          Accept: '*/*',
        };
        // Playlists are fetched whole and rewritten; segments keep the range.
        if (req.headers?.range && !targetUrl.includes('.m3u8')) {
          headers.Range = String(req.headers.range);
        }

        const upstream = await fetch(targetUrl, {
          method: req.method || 'GET',
          headers,
        });
        res.setHeader('Access-Control-Allow-Origin', '*');

        const contentType = upstream.headers.get('content-type') || '';
        const isManifest =
          contentType.includes('mpegurl') || contentType.includes('m3u8') || targetUrl.includes('.m3u8');

        if (isManifest) {
          const text = await upstream.text();
          res.statusCode = upstream.ok ? 200 : upstream.status;
          res.setHeader('Content-Type', 'application/vnd.apple.mpegurl');
          res.setHeader('Cache-Control', 'no-store');
          res.end(rewrite(text, targetUrl));
          return;
        }

        res.statusCode = upstream.status;
        res.setHeader('Content-Type', contentType || 'application/octet-stream');
        res.setHeader('Cache-Control', upstream.ok ? 'public, max-age=15' : 'no-store');
        // Streamed, not buffered: a live radio stream never ends, and even a
        // segment should not have to fit in memory before it is sent.
        if (!upstream.body) {
          res.end();
          return;
        }
        const reader = upstream.body.getReader();
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          res.write(value);
        }
        res.end();
      } catch (error) {
        res.statusCode = 502;
        res.end(`Proxy error: ${error}`);
      }
    })();
  };
}

function proxyPlugin(): Plugin {
  return {
    name: 'televasty-proxy-dev',
    configureServer(server) {
      server.middlewares.use('/api/proxy', devProxy(isAllowedUrl));
      server.middlewares.use('/api/custom', devProxy(isPublicHttpUrl, rewriteCustomManifest));
      server.middlewares.use('/api/radio', devProxy(isAllowedRadioUrl));
    },
  };
}

export default defineConfig({
  define: {
    // Shown in the footer and in every bug report, so a cached bundle can be
    // recognised at a glance instead of being mistaken for a broken deploy.
    __BUILD_ID__: JSON.stringify(
      new Date().toISOString().slice(0, 16).replace(/[-:]/g, '').replace('T', '.'),
    ),
  },
  plugins: [
    react(),
    proxyPlugin(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      // The app registers the worker itself so a new build can offer a reload
      // instead of quietly swapping the bundle under a running player.
      injectRegister: false,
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
        clientsClaim: true,
        skipWaiting: true,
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
