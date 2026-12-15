import { z } from 'astro/zod';
import { allPicks, picksByTier } from './tiers.ts';

export const MAX_PICKS_PER_TIER = 5;

const text = z.string().trim().min(1);
const optionalText = z
  .string()
  .trim()
  .nullish()
  .transform((value) => value || undefined)
  .optional();

export const pickSchema = z.strictObject({
  title: text,
  url: z.url({ protocol: /^https?$/ }),
  source: text,
  via: text.optional(),
  paywalled: z.boolean().optional(),
  keep: z.boolean().default(true),
  why: optionalText,
  commentIt: optionalText,
  comment: optionalText,
});

export const issueSchema = z
  .strictObject({
    issue: z.number().int().positive(),
    from: z.coerce.date(),
    to: z.coerce.date(),
    pubDate: z.coerce.date(),
    mustRead: z.array(pickSchema).max(MAX_PICKS_PER_TIER).default([]),
    niceToRead: z.array(pickSchema).max(MAX_PICKS_PER_TIER).default([]),
    bonus: pickSchema.optional(),
  })
  .refine((issue) => issue.from.getTime() <= issue.to.getTime(), {
    message: '`from` must not be after `to`',
    path: ['from'],
  })
  .refine((issue) => allPicks(issue).length > 0, {
    message: 'an issue needs at least one pick',
  });

export type Pick = z.infer<typeof pickSchema>;
export type Issue = z.infer<typeof issueSchema>;

export interface PublishedPick {
  title: string;
  url: string;
  source: string;
  via?: string;
  paywalled?: boolean;
  comment: string;
  commentIt: string;
}

export interface PublishedIssue {
  issue: number;
  from: Date;
  to: Date;
  pubDate: Date;
  mustRead: PublishedPick[];
  niceToRead: PublishedPick[];
  bonus?: PublishedPick;
}

export function pickPlace(tier: string, index: number): string {
  return tier === 'bonus' ? tier : `${tier}.${index}`;
}

export function unpublishablePicks(issue: Issue): string[] {
  return picksByTier(issue).flatMap(({ tier, picks }) =>
    picks.flatMap((pick, index) => {
      if (!pick.keep || (pick.comment !== undefined && pick.commentIt !== undefined)) return [];
      return [`${pickPlace(tier, index)}: a kept pick needs commentIt and comment before it is published`];
    }),
  );
}

function toPublished({ title, url, source, via, paywalled, comment, commentIt }: Pick): PublishedPick {
  return { title, url, source, via, paywalled, comment: comment ?? '', commentIt: commentIt ?? '' };
}

export function publishedView(issue: Issue): PublishedIssue {
  const kept = (picks: Pick[]) => picks.filter((pick) => pick.keep).map(toPublished);
  const [bonus] = kept(issue.bonus === undefined ? [] : [issue.bonus]);
  return { issue: issue.issue, from: issue.from, to: issue.to, pubDate: issue.pubDate, mustRead: kept(issue.mustRead), niceToRead: kept(issue.niceToRead), bonus };
}

export const publishedIssueSchema = issueSchema
  .superRefine((issue, context) => {
    for (const message of unpublishablePicks(issue)) context.addIssue({ code: 'custom', message });
    if (allPicks(publishedView(issue)).length === 0) context.addIssue({ code: 'custom', message: 'keep at least one pick' });
  })
  .transform(publishedView);
