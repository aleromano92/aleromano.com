import { createHash } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { entries } from 'tar';

const MIRROR_URL = 'https://raw.githubusercontent.com/GitSquared/node-geolite2-redist/master/redist/';
const COUNTRY_DATABASE = 'GeoLite2-Country.mmdb';

export const COUNTRY_ARCHIVE_URL = `${MIRROR_URL}GeoLite2-Country.tar.gz`;
export const COUNTRY_CHECKSUM_URL = `${MIRROR_URL}GeoLite2-Country.mmdb.sha384`;

function sha384(bytes: Uint8Array): string {
  return createHash('sha384').update(bytes).digest('hex');
}

async function fetchOk(url: string): Promise<Response> {
  const response = await fetch(url);
  if (!response.ok || response.body === null) throw new Error(`${url} answered ${response.status}`);
  return response;
}

async function publishedChecksum(): Promise<string> {
  return (await (await fetchOk(COUNTRY_CHECKSUM_URL)).text()).trim();
}

async function readLocal(file: string): Promise<Uint8Array | null> {
  try {
    return await readFile(file);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw error;
  }
}

async function downloadDatabase(): Promise<Uint8Array> {
  const { body } = await fetchOk(COUNTRY_ARCHIVE_URL);
  for await (const entry of entries(body!)) {
    if (path.posix.basename(entry.path) === COUNTRY_DATABASE) return await entry.bytes();
  }
  throw new Error(`${COUNTRY_ARCHIVE_URL} has no ${COUNTRY_DATABASE}`);
}

async function writeAtomically(file: string, bytes: Uint8Array): Promise<void> {
  await mkdir(path.dirname(file), { recursive: true });
  const temporary = `${file}.${process.pid}.tmp`;
  await writeFile(temporary, bytes);
  await rename(temporary, file);
}

export async function refreshCountryDatabase(dir: string): Promise<{ path: string; updated: boolean }> {
  const file = path.join(dir, COUNTRY_DATABASE);
  const checksum = await publishedChecksum();
  const local = await readLocal(file);
  if (local !== null && sha384(local) === checksum) return { path: file, updated: false };

  const database = await downloadDatabase();
  if (sha384(database) !== checksum) throw new Error(`${COUNTRY_DATABASE} does not match its published checksum`);
  await writeAtomically(file, database);
  return { path: file, updated: true };
}

export async function ensureCountryDatabase(dir: string): Promise<string> {
  try {
    return (await refreshCountryDatabase(dir)).path;
  } catch (error) {
    const file = path.join(dir, COUNTRY_DATABASE);
    if ((await readLocal(file)) === null) throw error;
    console.error('[GeoIP] Could not refresh the country database, using the local copy', error);
    return file;
  }
}
