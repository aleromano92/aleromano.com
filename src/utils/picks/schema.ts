import { z } from 'astro/zod';
import { allPicks } from './tiers.ts';

export const MAX_PICKS_PER_TIER = 5;

const text = z.string().trim().min(1);

export const pickSchema = z.strictObject({
  title: text,
  url: z.url({ protocol: /^https?$/ }),
  source: text,
  via: text.optional(),
  paywalled: z.boolean().optional(),
  comment: text,
  commentIt: text.optional(),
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
