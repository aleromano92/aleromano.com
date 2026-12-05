import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { http, HttpResponse } from 'msw';
import { create, WriteEntry } from 'tar';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { server } from '../mocks/server';
import { COUNTRY_ARCHIVE_URL, COUNTRY_CHECKSUM_URL, ensureCountryDatabase, refreshCountryDatabase } from './geoip-database';

const published = new TextEncoder().encode('published country database');
const sha384 = (bytes: Uint8Array) => createHash('sha384').update(bytes).digest('hex');

async function archiveOf(files: Record<string, Uint8Array>): Promise<ArrayBuffer> {
  const entries = Object.entries(files).map(([entryPath, body]) => new WriteEntry({ path: entryPath }, body));
  return new Response(create({ gzip: true }, entries)).arrayBuffer();
}

let dir: string;
let archiveRequests: number;

interface Mirror {
  checksum?: string;
  files?: Record<string, Uint8Array>;
}

function serveMirror({ checksum = sha384(published), files = { 'GeoLite2-Country_20261201/GeoLite2-Country.mmdb': published } }: Mirror = {}) {
  server.use(
    http.get(COUNTRY_CHECKSUM_URL, () => HttpResponse.text(`${checksum}\n`)),
    http.get(COUNTRY_ARCHIVE_URL, async () => {
      archiveRequests += 1;
      return HttpResponse.arrayBuffer(await archiveOf(files));
    }),
  );
}

function mirrorDown() {
  server.use(
    http.get(COUNTRY_CHECKSUM_URL, () => HttpResponse.error()),
    http.get(COUNTRY_ARCHIVE_URL, () => HttpResponse.error()),
  );
}

beforeEach(async () => {
  dir = await mkdtemp(path.join(tmpdir(), 'geoip-'));
  archiveRequests = 0;
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe('refreshCountryDatabase', () => {
  it('downloads the database when there is none', async () => {
    serveMirror();
    const result = await refreshCountryDatabase(dir);
    expect(result).toEqual({ path: path.join(dir, 'GeoLite2-Country.mmdb'), updated: true });
    expect(await readFile(result.path)).toEqual(Buffer.from(published));
  });

  it('keeps a local copy that matches the published checksum, without downloading', async () => {
    serveMirror();
    await writeFile(path.join(dir, 'GeoLite2-Country.mmdb'), published);
    expect((await refreshCountryDatabase(dir)).updated).toBe(false);
    expect(archiveRequests).toBe(0);
  });

  it('replaces an outdated local copy', async () => {
    serveMirror();
    await writeFile(path.join(dir, 'GeoLite2-Country.mmdb'), 'last week');
    expect((await refreshCountryDatabase(dir)).updated).toBe(true);
    expect(await readFile(path.join(dir, 'GeoLite2-Country.mmdb'), 'utf8')).toBe('published country database');
  });

  it('rejects a download that does not match the published checksum, and keeps the old copy', async () => {
    serveMirror({ checksum: sha384(new TextEncoder().encode('something else')) });
    await writeFile(path.join(dir, 'GeoLite2-Country.mmdb'), 'last week');
    await expect(refreshCountryDatabase(dir)).rejects.toThrow(/does not match its published checksum/);
    expect(await readFile(path.join(dir, 'GeoLite2-Country.mmdb'), 'utf8')).toBe('last week');
  });

  it('reads a database followed by other files, as the mirror packs it', async () => {
    const large = new Uint8Array(512 * 1024).map((_, i) => i % 251);
    serveMirror({
      checksum: sha384(large),
      files: {
        'GeoLite2-Country_20261204/GeoLite2-Country.mmdb': large,
        'GeoLite2-Country_20261204/COPYRIGHT.txt': new TextEncoder().encode('copyright'),
        'GeoLite2-Country_20261204/LICENSE.txt': new TextEncoder().encode('license'),
      },
    });
    const result = await refreshCountryDatabase(dir);
    expect(sha384(await readFile(result.path))).toBe(sha384(large));
  });

  it('ignores other files in the archive, wherever they point', async () => {
    serveMirror({ files: { '../../escape.mmdb': published, 'GeoLite2-Country_20261201/GeoLite2-Country.mmdb': published } });
    await refreshCountryDatabase(dir);
    await expect(readFile(path.join(dir, '..', '..', 'escape.mmdb'))).rejects.toThrow(/ENOENT/);
  });

  it('fails when the archive has no country database', async () => {
    serveMirror({ files: { 'README.txt': published } });
    await expect(refreshCountryDatabase(dir)).rejects.toThrow(/has no GeoLite2-Country.mmdb/);
  });
});

describe('ensureCountryDatabase', () => {
  it('falls back to the local copy when the mirror is down', async () => {
    mirrorDown();
    await writeFile(path.join(dir, 'GeoLite2-Country.mmdb'), published);
    expect(await ensureCountryDatabase(dir)).toBe(path.join(dir, 'GeoLite2-Country.mmdb'));
  });

  it('fails when the mirror is down and there is no local copy', async () => {
    mirrorDown();
    await expect(ensureCountryDatabase(dir)).rejects.toThrow();
  });
});
