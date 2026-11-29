import { describe, it, expect } from 'vitest';
import { latestIssueNumber, parseIssue } from './software-lead-weekly.ts';

const issueHtml = `<!DOCTYPE html><html><head><title>Issue #731, 27th November 2026 - SoftwareLeadWeekly</title></head><body>
<h2 class="topic-title" data-v-1>This Week&#39;s Favorite</h2><hr>
<div data-v-1><a href="https://x.com/someone/status/2124150741766168666?s=20" class="post-title" data-v-1>The CEO Sets the Pace</a><br data-v-1>4 minutes read.<br data-v-1><br data-v-1> Ashesh Jain shares how he checks in: &quot;ask a follow-up&quot;. See <a class="mention" href="https://example.com/m">this thread</a> too. <br data-v-1><br data-v-1><b data-v-1>Read</b> it later via <a href="http://www.instapaper.com/hello2?url=x">Instapaper</a>. <br><b> Share</b> it via <a href="http://twitter.com/share?text=x">Twitter</a></div>
<h2 class="topic-title" data-v-1>Culture</h2><hr>
<div data-v-1><a href="https://youtu.be/O_zcc6Xl12g" class="post-title" data-v-1>All Code Is Slop. Except Mine. (Video)</a><br data-v-1>18 minutes read.<br data-v-1><br data-v-1> Lauren Tan bans most code comments for agents. <br data-v-1><br data-v-1><b data-v-1>Read</b> it later via <a href="http://www.instapaper.com/hello2?url=y">Instapaper</a>.</div>
<div><a href="javascript:void(0)" class="post-title">Broken</a></div>
</body></html>`;

describe('parseIssue', () => {
  const issue = parseIssue(issueHtml);

  it('reads the issue date from the page title', () => {
    expect(issue.publishedAt?.toISOString()).toBe('2026-11-27T00:00:00.000Z');
  });

  it('extracts each item with a clean link, its reading time and Oren’s blurb', () => {
    expect(issue.items).toEqual([
      {
        title: 'The CEO Sets the Pace',
        url: 'https://x.com/someone/status/2124150741766168666',
        readingMinutes: 4,
        blurb: 'Ashesh Jain shares how he checks in: "ask a follow-up". See this thread too.',
      },
      {
        title: 'All Code Is Slop. Except Mine. (Video)',
        url: 'https://youtu.be/O_zcc6Xl12g',
        readingMinutes: 18,
        blurb: 'Lauren Tan bans most code comments for agents.',
      },
    ]);
  });

  it('copes with a page that has no recognisable date or items', () => {
    expect(parseIssue('<html><head><title>Oops</title></head></html>')).toEqual({ publishedAt: null, items: [] });
  });
});

describe('latestIssueNumber', () => {
  it('takes the highest issue linked from the home page', () => {
    expect(latestIssueNumber('<a href="/issues/729">x</a><a href="/issues/731">y</a><a href="/issues/730">z</a>')).toBe(731);
  });

  it('returns null when nothing is linked', () => {
    expect(latestIssueNumber('<html></html>')).toBeNull();
  });
});
