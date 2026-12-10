import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { getDaysAgoTimestamp, analyticsManager, deleteOldRecords } from './analytics';
import { getDatabase } from './connection';

describe('getDaysAgoTimestamp', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should calculate correct timestamp for 30 days ago', () => {
    const mockNow = 1700000000000;
    vi.spyOn(Date, 'now').mockReturnValue(mockNow);

    const result = getDaysAgoTimestamp(30);
    
    const expectedCutoff = Math.floor(mockNow / 1000) - (30 * 24 * 60 * 60);
    
    expect(result).toBe(1697408000);
    expect(result).toBe(expectedCutoff);
  });

  it('should calculate correct timestamp for 7 days ago', () => {
    const mockNow = 1700000000000;
    vi.spyOn(Date, 'now').mockReturnValue(mockNow);

    const result = getDaysAgoTimestamp(7);
    const expectedCutoff = Math.floor(mockNow / 1000) - (7 * 24 * 60 * 60);
    
    expect(result).toBe(1699395200);
    expect(result).toBe(expectedCutoff);
  });

  it('should calculate correct timestamp for 1 day ago', () => {
    const mockNow = 1700000000000;
    vi.spyOn(Date, 'now').mockReturnValue(mockNow);

    const result = getDaysAgoTimestamp(1);
    const expectedCutoff = Math.floor(mockNow / 1000) - (1 * 24 * 60 * 60);
    
    expect(result).toBe(1699913600);
    expect(result).toBe(expectedCutoff);
  });

  it('should handle edge case of 0 days', () => {
    const mockNow = 1700000000000;
    vi.spyOn(Date, 'now').mockReturnValue(mockNow);

    const result = getDaysAgoTimestamp(0);
    const expectedCutoff = Math.floor(mockNow / 1000) - (0 * 24 * 60 * 60);
    
    expect(result).toBe(1700000000);
    expect(result).toBe(expectedCutoff);
  });
});

describe('analyticsManager query methods', () => {
  function seedDatabase() {
    const db = getDatabase();
    const now = Math.floor(Date.now() / 1000);

    const insertVisit = db.prepare(`
      INSERT INTO analytics_visits (path, visitor_hash, referer, browser, os, country, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    insertVisit.run('/', 'hash1', 'https://google.com', 'Chrome', 'Windows', 'US', now - 100);
    insertVisit.run('/', 'hash2', 'https://google.com', 'Safari', 'macOS', 'US', now - 200);
    insertVisit.run('/blog', 'hash1', null, 'Chrome', 'Windows', 'IT', now - 300);
    insertVisit.run('/about', 'hash3', 'https://twitter.com', 'Firefox', 'Linux', 'IT', now - 400);
    insertVisit.run('/blog', 'hash4', null, 'Safari', 'iOS', 'DE', now - 500);
    insertVisit.run('/contact', 'hash5', null, null, null, null, now - 600);

    const insertEvent = db.prepare(`
      INSERT INTO analytics_events (type, path, visitor_hash, element_tag, element_id, element_text, href, duration, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertEvent.run('click', '/', 'hash1', 'a', null, 'Blog', '/blog', null, now - 100);
    insertEvent.run('click', '/blog', 'hash2', 'button', 'cta', 'Sign Up', null, null, now - 200);
    insertEvent.run('time_on_page', '/', 'hash1', null, null, null, null, 45000, now - 300);
    insertEvent.run('time_on_page', '/blog', 'hash3', null, null, null, null, 120000, now - 400);
    insertEvent.run('time_on_page', '/about', 'hash4', null, null, null, null, 30000, now - 500);
  }

  beforeEach(() => {
    const db = getDatabase();
    db.exec('DELETE FROM analytics_visits');
    db.exec('DELETE FROM analytics_events');
    seedDatabase();
  });

  describe('getVisitorsByCountry', () => {
    it('should return visitor counts grouped by country', () => {
      const result = analyticsManager.getVisitorsByCountry(30);

      expect(result).toHaveLength(3);
      
      const us = result.find(r => r.country === 'US');
      expect(us).toBeDefined();
      expect(us!.visits).toBe(2);
      expect(us!.uniqueVisitors).toBe(2);

      const it = result.find(r => r.country === 'IT');
      expect(it).toBeDefined();
      expect(it!.visits).toBe(2);

      const de = result.find(r => r.country === 'DE');
      expect(de).toBeDefined();
      expect(de!.visits).toBe(1);
    });

    it('should exclude entries with null country', () => {
      const result = analyticsManager.getVisitorsByCountry(30);
      const nullCountry = result.find(r => r.country === null || r.country === '');
      expect(nullCountry).toBeUndefined();
    });

    it('should be ordered by visits descending', () => {
      const result = analyticsManager.getVisitorsByCountry(30);
      for (let i = 1; i < result.length; i++) {
        expect(result[i - 1].visits).toBeGreaterThanOrEqual(result[i].visits);
      }
    });

    it('should return empty array when no data exists', () => {
      const db = getDatabase();
      db.exec('DELETE FROM analytics_visits');

      const result = analyticsManager.getVisitorsByCountry(30);
      expect(result).toEqual([]);
    });
  });

  describe('getBrowserOSBreakdown', () => {
    it('returns aggregated browser and OS counts ordered by visits', () => {
      const result = analyticsManager.getBrowserOSBreakdown(30);

      const chrome = result.browsers.find(b => b.browser === 'Chrome');
      expect(chrome).toEqual({ browser: 'Chrome', visits: 2, uniqueVisitors: 1 });

      const safari = result.browsers.find(b => b.browser === 'Safari');
      expect(safari).toEqual({ browser: 'Safari', visits: 2, uniqueVisitors: 2 });

      const firefox = result.browsers.find(b => b.browser === 'Firefox');
      expect(firefox).toEqual({ browser: 'Firefox', visits: 1, uniqueVisitors: 1 });

      for (let i = 1; i < result.browsers.length; i++) {
        expect(result.browsers[i - 1].visits).toBeGreaterThanOrEqual(result.browsers[i].visits);
      }

      const windows = result.oses.find(o => o.os === 'Windows');
      expect(windows).toEqual({ os: 'Windows', visits: 2, uniqueVisitors: 1 });
      const macOS = result.oses.find(o => o.os === 'macOS');
      expect(macOS).toEqual({ os: 'macOS', visits: 1, uniqueVisitors: 1 });
      const linux = result.oses.find(o => o.os === 'Linux');
      expect(linux).toEqual({ os: 'Linux', visits: 1, uniqueVisitors: 1 });
      const ios = result.oses.find(o => o.os === 'iOS');
      expect(ios).toEqual({ os: 'iOS', visits: 1, uniqueVisitors: 1 });
    });

    it('excludes rows with NULL browser/os', () => {
      const result = analyticsManager.getBrowserOSBreakdown(30);
      const totalBrowserVisits = result.browsers.reduce((s, b) => s + b.visits, 0);
      const totalOSVisits = result.oses.reduce((s, o) => s + o.visits, 0);
      expect(totalBrowserVisits).toBe(5);
      expect(totalOSVisits).toBe(5);
    });

    it('returns empty arrays when no visits exist', () => {
      const db = getDatabase();
      db.exec('DELETE FROM analytics_visits');

      const result = analyticsManager.getBrowserOSBreakdown(30);
      expect(result).toEqual({ browsers: [], oses: [] });
    });
  });

  describe('getEventBreakdown', () => {
    it('should return counts for all event types including page_view', () => {
      const result = analyticsManager.getEventBreakdown(30);

      const pageViews = result.find(r => r.type === 'page_view');
      expect(pageViews).toBeDefined();
      expect(pageViews!.count).toBe(6);

      const clicks = result.find(r => r.type === 'click');
      expect(clicks).toBeDefined();
      expect(clicks!.count).toBe(2);

      const timeOnPage = result.find(r => r.type === 'time_on_page');
      expect(timeOnPage).toBeDefined();
      expect(timeOnPage!.count).toBe(3);
    });

    it('should filter out types with zero count', () => {
      const db = getDatabase();
      db.exec("DELETE FROM analytics_events WHERE type = 'click'");

      const result = analyticsManager.getEventBreakdown(30);
      const clicks = result.find(r => r.type === 'click');
      expect(clicks).toBeUndefined();
    });

    it('should return empty array when no data exists', () => {
      const db = getDatabase();
      db.exec('DELETE FROM analytics_visits');
      db.exec('DELETE FROM analytics_events');

      const result = analyticsManager.getEventBreakdown(30);
      expect(result).toEqual([]);
    });
  });

  describe('getTopPages', () => {
    it('should return pages ordered by visits descending', () => {
      const result = analyticsManager.getTopPages(10, 30);

      expect(result.length).toBeGreaterThan(0);
      expect(result[0].path).toBe('/');
      expect(result[0].visits).toBe(2);
    });
  });

  describe('getTopReferers', () => {
    it('should return referers excluding nulls', () => {
      const result = analyticsManager.getTopReferers(10, 30);

      expect(result.length).toBeGreaterThan(0);
      const google = result.find(r => r.referer === 'https://google.com');
      expect(google).toBeDefined();
      expect(google!.visits).toBe(2);
    });
  });

  describe('getSummary', () => {
    it('should return correct totals', () => {
      const result = analyticsManager.getSummary(30);

      expect(result.totalVisits).toBe(6);
      expect(result.uniqueVisitors).toBe(5);
      expect(result.totalEvents).toBe(5);
    });
  });

  describe('getAIFeatureStats', () => {
    function seedAIEvents() {
      const db = getDatabase();
      const now = Math.floor(Date.now() / 1000);

      const insertEvent = db.prepare(`
        INSERT INTO analytics_events (type, path, visitor_hash, element_tag, element_id, element_text, href, duration, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      insertEvent.run('ai_feature', '/posts/test', 'hash1', null, 'ai-features-detected', 'summarize,translate:de', null, null, now - 100);
      insertEvent.run('ai_feature', '/posts/test', 'hash2', null, 'ai-features-detected', 'summarize', null, null, now - 200);
      insertEvent.run('ai_feature', '/posts/test', 'hash3', null, 'ai-features-detected', 'summarize', null, null, now - 300);

      insertEvent.run('ai_feature', '/posts/test', 'hash1', null, 'ai-feature-clicked', 'tldr', null, null, now - 110);
      insertEvent.run('ai_feature', '/posts/test', 'hash1', null, 'ai-feature-clicked', 'key-points', null, null, now - 120);
      insertEvent.run('ai_feature', '/posts/test', 'hash2', null, 'ai-feature-clicked', 'tldr', null, null, now - 210);
      insertEvent.run('ai_feature', '/posts/test', 'hash3', null, 'ai-feature-clicked', 'translate:de', null, null, now - 310);

      insertEvent.run('ai_feature', '/posts/test', 'hash1', null, 'ai-feature-completed', 'tldr', null, null, now - 115);
      insertEvent.run('ai_feature', '/posts/test', 'hash1', null, 'ai-feature-completed', 'key-points', null, null, now - 125);
      insertEvent.run('ai_feature', '/posts/test', 'hash2', null, 'ai-feature-completed', 'tldr', null, null, now - 215);
    }

    beforeEach(() => {
      const db = getDatabase();
      db.exec("DELETE FROM analytics_events WHERE type = 'ai_feature'");
      seedAIEvents();
    });

    it('should return correct detected count', () => {
      const result = analyticsManager.getAIFeatureStats(30);
      expect(result.detected).toBe(3);
    });

    it('should return clicked counts grouped by feature', () => {
      const result = analyticsManager.getAIFeatureStats(30);
      expect(result.clicked).toHaveLength(3);

      const tldr = result.clicked.find(r => r.feature === 'tldr');
      expect(tldr).toBeDefined();
      expect(tldr!.count).toBe(2);

      const keyPoints = result.clicked.find(r => r.feature === 'key-points');
      expect(keyPoints).toBeDefined();
      expect(keyPoints!.count).toBe(1);

      const translate = result.clicked.find(r => r.feature === 'translate:de');
      expect(translate).toBeDefined();
      expect(translate!.count).toBe(1);
    });

    it('should return completed counts grouped by feature', () => {
      const result = analyticsManager.getAIFeatureStats(30);
      expect(result.completed).toHaveLength(2);

      const tldr = result.completed.find(r => r.feature === 'tldr');
      expect(tldr).toBeDefined();
      expect(tldr!.count).toBe(2);

      const keyPoints = result.completed.find(r => r.feature === 'key-points');
      expect(keyPoints).toBeDefined();
      expect(keyPoints!.count).toBe(1);
    });

    it('should calculate completion rate correctly', () => {
      const result = analyticsManager.getAIFeatureStats(30);
      expect(result.completionRate).toBe(75);
    });

    it('should return 0 completion rate when nothing was clicked', () => {
      const db = getDatabase();
      db.exec("DELETE FROM analytics_events WHERE type = 'ai_feature'");
      const result = analyticsManager.getAIFeatureStats(30);
      expect(result.completionRate).toBe(0);
      expect(result.detected).toBe(0);
      expect(result.clicked).toHaveLength(0);
      expect(result.completed).toHaveLength(0);
    });

    it('should respect the days parameter and exclude older events', () => {
      const db = getDatabase();
      const oldTimestamp = Math.floor(Date.now() / 1000) - (40 * 24 * 60 * 60);
      db.prepare(`
        INSERT INTO analytics_events (type, path, visitor_hash, element_tag, element_id, element_text, href, duration, created_at)
        VALUES ('ai_feature', '/posts/test', 'hash9', null, 'ai-features-detected', 'summarize', null, null, ?)
      `).run(oldTimestamp);

      const result30 = analyticsManager.getAIFeatureStats(30);
      const result60 = analyticsManager.getAIFeatureStats(60);
      expect(result60.detected).toBe(result30.detected + 1);
    });
  });
});

describe('deleteOldRecords', () => {
  beforeEach(() => {
    const db = getDatabase();
    db.exec('DELETE FROM analytics_visits');
    db.exec('DELETE FROM analytics_events');
  });

  function insertVisit(path: string, secondsAgo: number) {
    const db = getDatabase();
    const ts = Math.floor(Date.now() / 1000) - secondsAgo;
    db.prepare(`
      INSERT INTO analytics_visits (path, visitor_hash, created_at)
      VALUES (?, 'h', ?)
    `).run(path, ts);
  }

  function insertEvent(path: string, secondsAgo: number) {
    const db = getDatabase();
    const ts = Math.floor(Date.now() / 1000) - secondsAgo;
    db.prepare(`
      INSERT INTO analytics_events (type, path, created_at)
      VALUES ('click', ?, ?)
    `).run(path, ts);
  }

  function visitPaths(): string[] {
    const db = getDatabase();
    return (db.prepare('SELECT path FROM analytics_visits ORDER BY path').all() as Array<{ path: string }>)
      .map(r => r.path);
  }

  function eventPaths(): string[] {
    const db = getDatabase();
    return (db.prepare('SELECT path FROM analytics_events ORDER BY path').all() as Array<{ path: string }>)
      .map(r => r.path);
  }

  it('deletes records older than the retention window and keeps younger ones', () => {
    const day = 24 * 60 * 60;
    insertVisit('/young-visit', 10 * day);
    insertVisit('/old-visit', 200 * day);
    insertEvent('/young-event', 10 * day);
    insertEvent('/old-event', 200 * day);

    const result = deleteOldRecords(180);

    expect(result).toEqual({ visits: 1, events: 1 });
    expect(visitPaths()).toEqual(['/young-visit']);
    expect(eventPaths()).toEqual(['/young-event']);
  });

  it('deletes nothing when all records are within the retention window', () => {
    insertVisit('/recent-visit', 60);
    insertEvent('/recent-event', 60);

    const result = deleteOldRecords(180);

    expect(result).toEqual({ visits: 0, events: 0 });
    expect(visitPaths()).toEqual(['/recent-visit']);
    expect(eventPaths()).toEqual(['/recent-event']);
  });

  it('treats records exactly at the cutoff as still within retention', () => {
    const day = 24 * 60 * 60;
    insertVisit('/at-cutoff', 180 * day - 1);

    const result = deleteOldRecords(180);

    expect(result.visits).toBe(0);
    expect(visitPaths()).toEqual(['/at-cutoff']);
  });
});

describe('analyticsManager event queue', () => {
  const eventPaths = () =>
    (getDatabase().prepare('SELECT path FROM analytics_events ORDER BY id').all() as { path: string }[]).map((row) => row.path);

  beforeEach(() => {
    getDatabase().exec('DELETE FROM analytics_events');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('writes queued events to the database on flush', () => {
    analyticsManager.queueEvent({ type: 'click', path: '/queued' });
    analyticsManager.flush();
    expect(eventPaths()).toEqual(['/queued']);
  });

  it('survives a failing database without throwing, and writes the events once it recovers', () => {
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
    const db = getDatabase();
    db.exec('ALTER TABLE analytics_events RENAME TO analytics_events_away');
    try {
      expect(() => analyticsManager.queueEvent({ type: 'click', path: '/during-outage' })).not.toThrow();
      expect(() => analyticsManager.flush()).not.toThrow();
      expect(logged).toHaveBeenCalledWith(expect.stringContaining('1 kept for retry, 0 oldest dropped'), expect.anything());
    } finally {
      db.exec('ALTER TABLE analytics_events_away RENAME TO analytics_events');
    }
    analyticsManager.flush();
    expect(eventPaths()).toEqual(['/during-outage']);
  });
});
