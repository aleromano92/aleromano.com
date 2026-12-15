import type { SupportedLanguage } from '../../types/i18n';
import { commentSegments } from './comment-links';
import { formatIssueRange, getIssueUrl, issueTitle, pickComment, pickCredits } from './issues';
import type { PublishedIssue as Issue, PublishedPick as Pick } from './schema';
import { allPicks, picksByTier } from './tiers';
import { getPicksTranslations } from './translations';
import type { PicksTranslations } from './translations';

const HTML_ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (char) => HTML_ESCAPES[char]);
}

function commentHtml(comment: string): string {
  return commentSegments(comment)
    .map(({ text, href }) => (href === undefined ? escapeHtml(text) : `<a href="${escapeHtml(href)}">${escapeHtml(text)}</a>`))
    .join('');
}

function pickHtml(pick: Pick, language: SupportedLanguage, t: PicksTranslations): string {
  return [
    '<li>',
    `<p><a href="${escapeHtml(pick.url)}">${escapeHtml(pick.title)}</a><br><small>${escapeHtml(pickCredits(pick, t))}</small></p>`,
    `<p>${commentHtml(pickComment(pick, language).text)}</p>`,
    '</li>',
  ].join('');
}

export function issueFeedContent(issue: Issue, language: SupportedLanguage): string {
  const t = getPicksTranslations(language);
  const sections = picksByTier(issue).map(
    ({ tier, picks }) => `<h2>${escapeHtml(t.tiers[tier])}</h2><ul>${picks.map((pick) => pickHtml(pick, language, t)).join('')}</ul>`,
  );
  return `${sections.join('\n')}\n<p><em>${escapeHtml(t.disclosure)}</em></p>`;
}

export function issueFeedDescription(issue: Issue): string {
  const headline = issue.mustRead.length > 0 ? issue.mustRead : allPicks(issue);
  return headline.map((pick) => pick.title).join(' · ');
}

export function issueLlmsLine(slug: string, issue: Issue): string {
  const label = `${issueTitle(issue.issue)} (${formatIssueRange(issue.from, issue.to, 'en')})`;
  return `- [${label}](${getIssueUrl(slug, 'en')}): ${issueFeedDescription(issue)}`;
}
