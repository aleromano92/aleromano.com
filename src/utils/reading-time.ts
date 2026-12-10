const WORDS_PER_MINUTE = 195;

export function minutesToRead(wordCount: number): number {
    return Math.max(1, Math.ceil(wordCount / WORDS_PER_MINUTE));
}

const NAMED_ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const MAX_CODE_POINT = 0x10ffff;

function fromCodePoint(codePoint: number, entity: string): string {
    return Number.isInteger(codePoint) && codePoint > 0 && codePoint <= MAX_CODE_POINT ? String.fromCodePoint(codePoint) : entity;
}

function decodeEntity(entity: string, body: string): string {
    if (/^#x/i.test(body)) return fromCodePoint(parseInt(body.slice(2), 16), entity);
    if (body.startsWith('#')) return fromCodePoint(parseInt(body.slice(1), 10), entity);
    return NAMED_ENTITIES[body.toLowerCase()] ?? entity;
}

export function stripHtmlToPlainText(html: string): string {
    return html
        .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, ' ')
        .replace(/<[^>]*>/g, ' ')
        .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, decodeEntity)
        .replace(/\s+/g, ' ')
        .trim();
}

export function stripMarkdownToPlainText(markdown: string): string {
    return markdown
        .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
        .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
        .replace(/<[^>]*>/g, ' ')
        .replace(/[#*_~`>|]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

export function getMarkdownReadingTime(markdown: string): number {
    const text = stripMarkdownToPlainText(markdown);
    return minutesToRead(text === '' ? 0 : text.split(' ').length);
}
