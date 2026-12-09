import { z } from 'astro/zod';

const YEAR_AND_MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

export const roleSchema = z.object({
  role: z.string().min(1),
  place: z.string().min(1),
  from: z.string().regex(YEAR_AND_MONTH),
  to: z.string().regex(YEAR_AND_MONTH).optional(),
});

export type Role = z.infer<typeof roleSchema>;

export function newestRoleFirst<T extends { data: Pick<Role, 'from'> }>(roles: readonly T[]): T[] {
  return [...roles].sort((a, b) => b.data.from.localeCompare(a.data.from));
}

export function rolePeriod(role: Pick<Role, 'from' | 'to'>): string {
  return `${role.from} - ${role.to ?? 'present'}`;
}
