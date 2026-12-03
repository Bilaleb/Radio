// Fails the build when a channel asks a proxy to fetch a host that is missing
// from the allowlist. Channels played directly by the browser (the news feeds)
// need no entry; only `/api/proxy` and `/api/custom` targets are checked.
//
// The allowlist lives in src/lib/streamProxy.ts and is shared by the Vercel
// functions and the dev server, so a channel whose host is missing there can
// work locally and answer 403 in production. This check runs before a build.

import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const out = await mkdtemp(join(tmpdir(), 'televasty-check-'));

async function load(entry) {
  const file = join(out, entry.replace(/[^a-z0-9]+/gi, '-') + '.mjs');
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

function hostOf(value) {
  try {
    return new URL(value).hostname.toLowerCase();
  } catch {
    return null;
  }
}

/** The URL a proxy path relays, and the feed inside a nested mirror path. */
function relayed(target) {
  const urls = [target];
  try {
    const inner = new URL(target).searchParams.get('url');
    if (inner) urls.push(inner);
  } catch {
    // Not a URL; nothing more to unwrap.
  }
  return urls;
}

const [{ extraChannels, alwanChannels }, { snrtChannels }, proxy] = await Promise.all([
  load('src/lib/channels.ts'),
  load('src/lib/snrt.ts'),
  load('src/lib/streamProxy.ts'),
]);

const channels = [...snrtChannels, ...extraChannels, ...alwanChannels];
const problems = [];
const used = new Set();

for (const channel of channels) {
  // SNRT manifests are token-signed and played directly, not proxied.
  if (channel.snrt) continue;
  for (const source of [channel.url, ...(channel.servers ?? [])]) {
    const match = /^\/api\/(proxy|custom)\?url=([^&]+)$/.exec(source);
    if (!match) continue;
    const [, kind, encoded] = match;
    const target = decodeURIComponent(encoded);
    for (const url of relayed(target)) {
      const host = hostOf(url);
      if (!host) continue;
      if (kind === 'custom') {
        used.add(host);
        if (!proxy.isPublicHttpUrl(url)) problems.push(`${channel.name}: ${host} is not public HTTP`);
        continue;
      }
      if (proxy.isAllowedUrl(url)) used.add(host);
      else problems.push(`${channel.name}: ${host} is not in ALLOWED_HOSTS`);
    }
  }
}

await rm(out, { recursive: true, force: true });

if (problems.length) {
  console.error('Channels the production proxy would refuse:');
  for (const problem of problems) console.error('  ' + problem);
  console.error('Add the hosts to ALLOWED_HOSTS in src/lib/streamProxy.ts.');
  process.exit(1);
}

const unused = proxy.ALLOWED_HOSTS.filter((host) => !used.has(host));
if (unused.length) {
  console.warn(`Allowlisted but unused by any channel: ${unused.join(', ')}`);
}

console.log(`All ${channels.length} channels are allowed through the proxy.`);
