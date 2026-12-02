import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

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
          try {
            const upstream = await fetch(targetUrl, {
              method: req.method || 'GET',
              headers: {
                'Origin': 'https://alwanlive.stream',
                'Referer': 'https://alwanlive.stream/',
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                'Accept': '*/*',
              },
            });
            res.statusCode = upstream.status;
            res.setHeader('Access-Control-Allow-Origin', '*');
            const contentType = upstream.headers.get('content-type') || '';
            const allowedHosts = [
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
            function isAllowed(urlStr: string): boolean {
              try {
                const u = new URL(urlStr);
                return allowedHosts.some((h) => u.hostname === h || u.hostname.endsWith('.' + h));
              } catch {
                return false;
              }
            }
            if (contentType.includes('mpegurl') || contentType.includes('m3u8')) {
              res.setHeader('Content-Type', 'application/vnd.apple.mpegurl');
              const text = await upstream.text();
              const rewritten = text.replace(/\b(https?:\/\/[^\s"'<>]+)\b/g, (m: string) => {
                if (!isAllowed(m)) return m;
                return '/api/proxy?url=' + encodeURIComponent(m);
              });
              res.end(rewritten);
            } else {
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
