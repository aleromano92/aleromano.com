import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockGet = vi.fn();
const mockReader = { get: mockGet };
const mockOpen = vi.fn();
const mockEnsure = vi.fn();

vi.mock('./geoip-database', () => ({
  ensureCountryDatabase: mockEnsure,
  refreshCountryDatabase: vi.fn().mockResolvedValue({ path: '/data/geoip/GeoLite2-Country.mmdb', updated: false }),
}));

vi.mock('maxmind', () => ({
  default: { open: mockOpen },
}));

describe('GeoIP utility', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.resetModules();
    mockEnsure.mockResolvedValue('/data/geoip/GeoLite2-Country.mmdb');
    mockOpen.mockResolvedValue(mockReader);
  });

  describe('geoIpDir', () => {
    it('uses GEOIP_DIR when it is set', async () => {
      const { geoIpDir } = await import('./geoip');
      expect(geoIpDir({ GEOIP_DIR: '/srv/geoip', DATABASE_PATH: '/app/data/main.db' })).toBe('/srv/geoip');
    });

    it('sits next to the SQLite database otherwise, so it lives on the same volume', async () => {
      const { geoIpDir } = await import('./geoip');
      expect(geoIpDir({ DATABASE_PATH: '/app/data/main.db' })).toBe('/app/data/geoip');
    });

    it('falls back to ./data/geoip', async () => {
      const { geoIpDir } = await import('./geoip');
      expect(geoIpDir({})).toBe('data/geoip');
    });
  });

  describe('reader', () => {
    it('opens the downloaded database once, and reloads it when the file changes', async () => {
      mockGet.mockReturnValue({ country: { iso_code: 'IT' } });
      const { getCountryFromIP } = await import('./geoip');

      await getCountryFromIP('185.194.81.29');
      await getCountryFromIP('185.194.81.30');

      expect(mockEnsure).toHaveBeenCalledTimes(1);
      expect(mockOpen).toHaveBeenCalledTimes(1);
      expect(mockOpen).toHaveBeenCalledWith('/data/geoip/GeoLite2-Country.mmdb', {
        watchForUpdates: true,
        watchForUpdatesNonPersistent: true,
      });
    });

    it('tries again on the next request after the database could not be fetched', async () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      mockEnsure.mockRejectedValueOnce(new Error('mirror down'));
      mockGet.mockReturnValue({ country: { iso_code: 'IT' } });
      const { getCountryFromIP } = await import('./geoip');

      expect(await getCountryFromIP('185.194.81.29')).toBeNull();
      expect(await getCountryFromIP('185.194.81.29')).toBe('IT');
      expect(mockEnsure).toHaveBeenCalledTimes(2);
      consoleSpy.mockRestore();
    });
  });

  describe('getCountryFromIP', () => {
    it('should return country code for a valid IP', async () => {
      mockGet.mockReturnValue({ country: { iso_code: 'IT' } });
      const { getCountryFromIP } = await import('./geoip');

      const result = await getCountryFromIP('185.194.81.29');

      expect(result).toBe('IT');
      expect(mockGet).toHaveBeenCalledWith('185.194.81.29');
    });

    it('should return null for localhost IPv4', async () => {
      const { getCountryFromIP } = await import('./geoip');

      const result = await getCountryFromIP('127.0.0.1');

      expect(result).toBeNull();
      expect(mockGet).not.toHaveBeenCalled();
    });

    it('should return null for localhost IPv6', async () => {
      const { getCountryFromIP } = await import('./geoip');

      const result = await getCountryFromIP('::1');

      expect(result).toBeNull();
      expect(mockGet).not.toHaveBeenCalled();
    });

    it('should return null for "unknown" IP', async () => {
      const { getCountryFromIP } = await import('./geoip');

      const result = await getCountryFromIP('unknown');

      expect(result).toBeNull();
      expect(mockGet).not.toHaveBeenCalled();
    });

    it('should return null for empty string', async () => {
      const { getCountryFromIP } = await import('./geoip');

      const result = await getCountryFromIP('');

      expect(result).toBeNull();
      expect(mockGet).not.toHaveBeenCalled();
    });

    it('should return null when maxmind returns null', async () => {
      mockGet.mockReturnValue(null);
      const { getCountryFromIP } = await import('./geoip');

      const result = await getCountryFromIP('10.0.0.1');

      expect(result).toBeNull();
    });

    it('should return null when country is missing from response', async () => {
      mockGet.mockReturnValue({ continent: { code: 'EU' } });
      const { getCountryFromIP } = await import('./geoip');

      const result = await getCountryFromIP('10.0.0.1');

      expect(result).toBeNull();
    });

    it('should return null and log error when reader throws', async () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      mockGet.mockImplementation(() => { throw new Error('DB read error'); });
      const { getCountryFromIP } = await import('./geoip');

      const result = await getCountryFromIP('8.8.8.8');

      expect(result).toBeNull();
      expect(consoleSpy).toHaveBeenCalledWith(
        '[GeoIP] Failed to resolve country for IP',
        '8.8.8.8',
        expect.any(Error)
      );
      consoleSpy.mockRestore();
    });
  });
});
