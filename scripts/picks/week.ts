const DAY_MS = 86_400_000;

export interface IssueWeek {
  from: Date;
  to: Date;
  endExclusive: Date;
  slug: string;
}

function startOfUtcDay(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_MS);
}

export function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function isoWeekSlug(date: Date): string {
  const day = startOfUtcDay(date);
  const thursday = addDays(day, 3 - ((day.getUTCDay() + 6) % 7));
  const isoYear = thursday.getUTCFullYear();
  const dayOfYear = (thursday.getTime() - Date.UTC(isoYear, 0, 1)) / DAY_MS;
  const week = Math.floor(dayOfYear / 7) + 1;
  return `${isoYear}-w${String(week).padStart(2, '0')}`;
}

export function issueWeekFor(now: Date): IssueWeek {
  const today = startOfUtcDay(now);
  const daysSinceMonday = (today.getUTCDay() + 6) % 7;
  const to = addDays(today, -(daysSinceMonday === 0 ? 7 : daysSinceMonday));
  return {
    from: addDays(to, -6),
    to,
    endExclusive: addDays(to, 1),
    slug: isoWeekSlug(to),
  };
}

export function isWithinWeek(date: Date, week: Pick<IssueWeek, 'from' | 'endExclusive'>): boolean {
  return date.getTime() >= week.from.getTime() && date.getTime() < week.endExclusive.getTime();
}
