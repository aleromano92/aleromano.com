const publishedIssueFiles = import.meta.glob('/src/content/picks/*.yaml', { query: '?raw', import: 'default' });

export function hasPublishedIssues(issueFiles: Record<string, unknown> = publishedIssueFiles): boolean {
  return Object.keys(issueFiles).length > 0;
}
