import path from 'node:path';
import maxmind, { type CountryResponse, type Reader } from 'maxmind';
import { ensureCountryDatabase, refreshCountryDatabase } from './geoip-database';

const REFRESH_INTERVAL_MS = 48 * 60 * 60 * 1000;

let readerPromise: Promise<Reader<CountryResponse>> | null = null;

export function geoIpDir(env: Record<string, string | undefined> = process.env): string {
  if (env.GEOIP_DIR) return env.GEOIP_DIR;
  return path.join(path.dirname(env.DATABASE_PATH ?? 'data/main.db'), 'geoip');
}

function keepRefreshing(dir: string): void {
  setInterval(() => {
    refreshCountryDatabase(dir).catch((error: unknown) => {
      console.error('[GeoIP] Could not refresh the country database', error);
    });
  }, REFRESH_INTERVAL_MS).unref();
}

async function openReader(): Promise<Reader<CountryResponse>> {
  const dir = geoIpDir();
  const file = await ensureCountryDatabase(dir);
  const reader = await maxmind.open<CountryResponse>(file, { watchForUpdates: true, watchForUpdatesNonPersistent: true });
  keepRefreshing(dir);
  return reader;
}

function getReader(): Promise<Reader<CountryResponse>> {
  if (!readerPromise) {
    readerPromise = openReader().catch((error: unknown) => {
      readerPromise = null;
      throw error;
    });
  }
  return readerPromise;
}

export async function getCountryFromIP(ip: string): Promise<string | null> {
  if (!ip || ip === 'unknown' || ip === '127.0.0.1' || ip === '::1') {
    return null;
  }

  try {
    const reader = await getReader();
    const result = reader.get(ip);
    return result?.country?.iso_code ?? null;
  } catch (error) {
    console.error('[GeoIP] Failed to resolve country for IP', ip, error);
    return null;
  }
}
