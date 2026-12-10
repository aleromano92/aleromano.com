import { describe, expect, it } from 'vitest';
import { newestRoleFirst, rolePeriod, roleSchema } from './cv';

const role = { role: 'Engineering Manager', place: 'Mollie, Milan (IT)', from: '2023-12' };

describe('a role of the CV', () => {
  it('needs a title, a place and the month it started', () => {
    expect(roleSchema.safeParse(role).success).toBe(true);
    expect(roleSchema.safeParse({ ...role, role: '' }).success).toBe(false);
    expect(roleSchema.safeParse({ ...role, place: '' }).success).toBe(false);
    expect(roleSchema.safeParse({ role: role.role, place: role.place }).success).toBe(false);
  });

  it('writes its months as a year and a month', () => {
    expect(roleSchema.safeParse({ ...role, to: '2025-03' }).success).toBe(true);
    for (const wrong of ['2023', '2023-13', '2023-00', '2023/12', '12-2023', 'x2023-12', '2023-12-01']) {
      expect(roleSchema.safeParse({ ...role, from: wrong }).success).toBe(false);
      expect(roleSchema.safeParse({ ...role, to: wrong }).success).toBe(false);
    }
  });

  it('is open until it has an end', () => {
    expect(rolePeriod({ from: '2025-03' })).toBe('2025-03 - present');
    expect(rolePeriod({ from: '2023-12', to: '2025-03' })).toBe('2023-12 - 2025-03');
  });
});

describe('the roles of the CV', () => {
  it('are listed from the most recent start', () => {
    const roles = ['2017-01', '2025-03', '2019-04'].map((from) => ({ data: { from } }));

    expect(newestRoleFirst(roles).map((entry) => entry.data.from)).toEqual(['2025-03', '2019-04', '2017-01']);
    expect(roles.map((entry) => entry.data.from)).toEqual(['2017-01', '2025-03', '2019-04']);
  });
});
