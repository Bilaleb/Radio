// Checks every curated channel against its real feed and writes the result to
// public/health.json, which the app reads to hide or demote dead sources.
//
// Run by .github/workflows/channel-health.yml on a schedule, and by hand with
// `npm run health`. A channel counts as up when its manifest answers and the
// first URI it lists (a segment, or the media playlist of a master) answers
// too, because a manifest on its own can list segments that are gone.

import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const OUT_DIR = 'public';
const OUT_FILE = join(OUT_DIR, 'health.json');
const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
const TIMEOUT_MS = 12000;
const CONCURRENCY = 6;

const dir = await mkdtemp(join(tmpdir(), 'televasty-health-'));

async function load(entry) {
  const file = join(dir, entry.replace(/[^a-z0-9]+/gi, '-') + '.mjs');
  await build({
    entryPoints: [entry],
    bundle: true,
    format: 'esm',
    platform: 'node',
    outfile: file,
    logLevel: 'silent',
  });
  return import(pathToFileURL(file).href);
}

async function get(url, headers) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    return await fetch(url, { headers, signal: controller.signal, redirect: 'follow' });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * A channel's url is the proxy path the app plays, not something fetch can
 * call, so the probe relays the feed the proxy would. Nested mirrors keep
 * their own absolute url and are followed as they are.
 */
function upstreamUrl(source) {
  const match = /^\/api\/(?:proxy|custom)\?url=(.+)$/.exec(source);
  return match ? decodeURIComponent(match[1]) : source;
}

async function checkSource(url, headers) {
  try {
    const response = await get(url, headers);
    if (!response.ok) return false;
    const type = response.headers.get('content-type') || '';
    const isManifest = type.includes('mpegurl') || type.includes('m3u8') || url.includes('.m3u8');
    if (!isManifest) return true;
    const text = await response.text();
    // The newest entry in the window, not the oldest: the first one can be
    // evicted between the playlist arriving and the segment being asked for.
    const lines = text
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith('#'));
    const newest = lines[lines.length - 1] ?? '';
    if (!newest) return false;
    const child = new URL(newest, url).toString();
    const childResponse = await get(child, headers);
    if (!childResponse.ok) return false;
    // A master playlist lists another playlist; one more hop confirms media.
    const childType = childResponse.headers.get('content-type') || '';
    if (childType.includes('mpegurl') || child.includes('.m3u8')) {
      const childText = await childResponse.text();
      return childText
        .split('\n')
        .map((line) => line.trim())
        .some((line) => line && !line.startsWith('#'));
    }
    return true;
  } catch {
    return false;
  }
}

const [{ fetchTvChannels }, proxy] = await Promise.all([
  load('src/lib/tv.ts'),
  load('src/lib/streamProxy.ts'),
]);

const channels = await fetchTvChannels();
const report = {};
const queue = [...channels];

async function worker() {
  for (;;) {
    const channel = queue.shift();
    if (!channel) return;
    // SNRT streams need a short-lived token, so a plain request would always
    // look broken; they are left out rather than reported down.
    if (channel.snrt) continue;
    const sources = (channel.servers?.length ? channel.servers : [channel.url]).slice(0, 3);
    const servers = [];
    for (const source of sources) {
      const upstream = upstreamUrl(source);
      const browser = proxy.browserHeaders(upstream);
      servers.push(
        await checkSource(upstream, {
          Origin: browser.origin,
          Referer: browser.referer,
          'User-Agent': UA,
          Accept: '*/*',
        }),
      );
    }
    const state = servers[0] || servers.some(Boolean) ? 'ok' : 'down';
    report[channel.id] = { state, servers };
    console.log(`${state === 'ok' ? 'ok  ' : 'DOWN'} ${channel.name}`);
  }
}

await Promise.all(Array.from({ length: CONCURRENCY }, worker));
await rm(dir, { recursive: true, force: true });

await mkdir(OUT_DIR, { recursive: true });
await writeFile(
  OUT_FILE,
  JSON.stringify({ checkedAt: new Date().toISOString(), channels: report }, null, 2) + '\n',
);

const down = Object.values(report).filter((entry) => entry.state === 'down').length;
console.log(`\n${Object.keys(report).length} channels checked, ${down} down → ${OUT_FILE}`);
