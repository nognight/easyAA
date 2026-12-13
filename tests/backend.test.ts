import { convexTest } from 'convex-test'
import { describe, expect, test } from 'vitest'
import { api } from '../convex/_generated/api'
import { assertAmount, assertBillDate } from '../convex/lib/bills'
import schema from '../convex/schema'

const modules = import.meta.glob('../convex/**/*.ts')

async function setup() {
  const t = convexTest(schema, modules)
  const ownerId = await t.run((ctx) =>
    ctx.db.insert('users', { name: 'Owner' }),
  )
  const guestId = await t.run((ctx) =>
    ctx.db.insert('users', { name: 'Guest' }),
  )
  const strangerId = await t.run((ctx) =>
    ctx.db.insert('users', { name: 'Stranger' }),
  )
  const owner = t.withIdentity({ subject: `${ownerId}|session` })
  const guest = t.withIdentity({ subject: `${guestId}|session` })
  const stranger = t.withIdentity({ subject: `${strangerId}|session` })
  const group = await owner.mutation(api.groups.create, {
    name: 'Trip',
    ownerName: 'Owner',
  })
  const member = await guest.mutation(api.members.join, {
    inviteCode: group.inviteCode,
    name: 'Guest',
  })
  return { t, owner, guest, stranger, group, member }
}

describe('backend regression coverage', () => {
  test('session user ids work and outsiders cannot read group data', async () => {
    const { t, owner, stranger, group, member } = await setup()
    expect(await owner.query(api.groups.listMine, {})).toHaveLength(1)
    expect(
      (await owner.query(api.members.me, { groupId: group.groupId }))?._id,
    ).toBe(group.memberId)
    await expect(
      t.query(api.groups.get, { groupId: group.groupId }),
    ).rejects.toThrow()
    await expect(
      stranger.query(api.members.list, { groupId: group.groupId }),
    ).rejects.toThrow()
    await expect(
      stranger.query(api.members.get, { memberId: member.memberId }),
    ).rejects.toThrow()
    await expect(
      stranger.query(api.bills.list, { groupId: group.groupId }),
    ).rejects.toThrow()
    await expect(
      stranger.query(api.settlements.preview, { groupId: group.groupId }),
    ).rejects.toThrow()
    const invite = await t.query(api.groups.getByInviteCode, {
      inviteCode: group.inviteCode,
    })
    expect(invite).not.toHaveProperty('ownerId')
  })

  test('only the original user can rejoin a departed member row', async () => {
    const { guest, stranger, group, member } = await setup()
    await guest.mutation(api.members.leave, { memberId: member.memberId })
    await expect(
      stranger.mutation(api.members.join, {
        inviteCode: group.inviteCode,
        name: 'Guest',
      }),
    ).rejects.toThrow('taken')
    expect(
      await guest.mutation(api.members.join, {
        inviteCode: group.inviteCode,
        name: 'Guest',
      }),
    ).toEqual(member)
  })

  test('paid transfers are not charged again and departed payers keep their credit', async () => {
    const { owner, guest, group, member } = await setup()
    await owner.mutation(api.bills.create, {
      groupId: group.groupId,
      title: 'Lunch',
      amount: 10.01,
      category: 'FOOD',
      payerId: member.memberId,
      billDate: '2026-11-03',
    })
    await guest.mutation(api.members.leave, { memberId: member.memberId })
    const preview = await owner.query(api.settlements.preview, {
      groupId: group.groupId,
    })
    expect(
      Math.round(preview.balances.reduce((sum, b) => sum + b.net, 0) * 100),
    ).toBe(0)
    expect(preview.transfers[0].toMemberId).toBe(member.memberId)
    await guest.mutation(api.members.join, {
      inviteCode: group.inviteCode,
      name: 'Guest',
    })
    await owner.mutation(api.settlements.plan, { groupId: group.groupId })
    const rows = await owner.query(api.settlements.list, {
      groupId: group.groupId,
    })
    await guest.mutation(api.settlements.markSettled, {
      settlementId: rows[0]._id,
    })
    expect(
      await owner.mutation(api.settlements.plan, { groupId: group.groupId }),
    ).toBe(0)
  })

  test('financial edits invalidate unpaid plans', async () => {
    const { owner, group } = await setup()
    const billId = await owner.mutation(api.bills.create, {
      groupId: group.groupId,
      title: 'Lunch',
      amount: 10,
      category: 'FOOD',
      payerId: group.memberId,
      billDate: '2026-11-03',
    })
    await owner.mutation(api.settlements.plan, { groupId: group.groupId })
    const [pending] = await owner.query(api.settlements.list, {
      groupId: group.groupId,
    })
    await owner.mutation(api.bills.update, { billId, amount: 20 })
    await expect(
      owner.mutation(api.settlements.markSettled, {
        settlementId: pending._id,
      }),
    ).rejects.toThrow('not found')
    expect(
      (await owner.query(api.settlements.preview, { groupId: group.groupId }))
        .transfers[0].amount,
    ).toBe(10)
  })

  test('rejects invalid dates and amounts', () => {
    for (const amount of [NaN, Infinity, 0, -1, 0.001, 1e-9, 1.00000001])
      expect(() => assertAmount(amount)).toThrow()
    expect(() => assertAmount(0.29)).not.toThrow()
    expect(() => assertBillDate('2026-02-30')).toThrow()
    expect(() => assertBillDate('2024-02-29')).not.toThrow()
  })
})
