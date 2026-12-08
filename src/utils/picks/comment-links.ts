export interface CommentSegment {
  text: string;
  href?: string;
}

const MARKDOWN_LINK = /\[([^\]\n]+)\]\((https:\/\/[^\s()]+)\)/g;
const ITALIAN_PAGE = /^https:\/\/aleromano\.com\/it(?=\/|$)/;

export function commentSegments(comment: string): CommentSegment[] {
  const segments: CommentSegment[] = [];
  let rest = 0;
  for (const match of comment.matchAll(MARKDOWN_LINK)) {
    if (match.index > rest) segments.push({ text: comment.slice(rest, match.index) });
    segments.push({ text: match[1], href: match[2] });
    rest = match.index + match[0].length;
  }
  if (rest < comment.length || segments.length === 0) segments.push({ text: comment.slice(rest) });
  return segments;
}

export function commentLinks(comment: string): string[] {
  return [...comment.matchAll(MARKDOWN_LINK)].map((match) => match[2]);
}

export function linkTarget(url: string): string {
  return url.replace(ITALIAN_PAGE, 'https://aleromano.com');
}
