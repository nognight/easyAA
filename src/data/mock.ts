import type { Bill, Group, Member } from '~/lib/types'

export const mockGroup: Group = {
  id: 'grp_1',
  name: 'Iceland Trip 2026',
  ownerId: 'usr_owner',
  inviteCode: 'ABC123',
  qrCodeUrl: '/join/ABC123',
  status: 'ACTIVE',
  createdAt: '2026-08-01T09:00:00.000Z',
}

export const mockMembers: Member[] = [
  {
    id: 'm1',
    groupId: 'grp_1',
    name: 'Alice',
    joinedAt: '2026-08-01T09:05:00.000Z',
    status: 'ACTIVE',
  },
  {
    id: 'm2',
    groupId: 'grp_1',
    name: 'Bob',
    joinedAt: '2026-08-01T09:06:00.000Z',
    status: 'ACTIVE',
  },
  {
    id: 'm3',
    groupId: 'grp_1',
    name: 'Carol',
    joinedAt: '2026-08-01T10:12:00.000Z',
    status: 'ACTIVE',
  },
  {
    id: 'm4',
    groupId: 'grp_1',
    name: 'Dave',
    joinedAt: '2026-08-02T08:30:00.000Z',
    status: 'ACTIVE',
  },
]

export const mockBills: Bill[] = [
  {
    id: 'b1',
    groupId: 'grp_1',
    title: 'Airport transfer',
    amount: 120,
    category: 'TRANSPORTATION',
    payerId: 'm1',
    billDate: '2026-08-03',
    creatorId: 'm1',
    createdAt: '2026-08-03T10:00:00.000Z',
    updatedAt: '2026-08-03T10:00:00.000Z',
  },
  {
    id: 'b2',
    groupId: 'grp_1',
    title: 'Guesthouse 3 nights',
    amount: 960,
    category: 'ACCOMMODATION',
    payerId: 'm2',
    billDate: '2026-08-03',
    creatorId: 'm2',
    createdAt: '2026-08-03T12:30:00.000Z',
    updatedAt: '2026-08-03T12:30:00.000Z',
  },
  {
    id: 'b3',
    groupId: 'grp_1',
    title: 'Groceries',
    amount: 86.4,
    category: 'FOOD',
    payerId: 'm3',
    billDate: '2026-08-04',
    creatorId: 'm3',
    createdAt: '2026-08-04T09:10:00.000Z',
    updatedAt: '2026-08-04T09:10:00.000Z',
  },
  {
    id: 'b4',
    groupId: 'grp_1',
    title: 'Blue Lagoon tickets',
    amount: 300,
    category: 'TICKETS',
    payerId: 'm1',
    billDate: '2026-08-04',
    creatorId: 'm4',
    createdAt: '2026-08-04T15:45:00.000Z',
    updatedAt: '2026-08-04T15:45:00.000Z',
  },
  {
    id: 'b5',
    groupId: 'grp_1',
    title: 'Rental car fuel',
    amount: 143.6,
    category: 'TRANSPORTATION',
    payerId: 'm4',
    billDate: '2026-08-05',
    creatorId: 'm4',
    createdAt: '2026-08-05T18:20:00.000Z',
    updatedAt: '2026-08-05T18:20:00.000Z',
  },
  {
    id: 'b6',
    groupId: 'grp_1',
    title: 'Group dinner',
    amount: 210,
    category: 'FOOD',
    payerId: 'm2',
    billDate: '2026-08-05',
    creatorId: 'm1',
    createdAt: '2026-08-05T21:00:00.000Z',
    updatedAt: '2026-08-05T21:00:00.000Z',
  },
]

/** Every bill category, in display order. */
export const BILL_CATEGORIES = [
  'TRANSPORTATION',
  'ACCOMMODATION',
  'FOOD',
  'TICKETS',
  'MISC',
] as const satisfies readonly Bill['category'][]

/**
 * Translation key for a category label, e.g. `categories.FOOD`.
 *
 * The copy lives in `src/i18n/locales/*`; `categoryLabel()` in
 * `src/lib/categoryLabel.ts` resolves it with the caller's `t`.
 */
export function categoryKey(category: Bill['category']) {
  return `categories.${category}` as const
}

export const categoryColors: Record<Bill['category'], string> = {
  // Brand greens first, then hues that stay distinguishable from them.
  TRANSPORTATION: '#4caf50',
  ACCOMMODATION: '#1b7439',
  FOOD: '#f59e0b',
  TICKETS: '#a855f7',
  MISC: '#94a3b8',
}
