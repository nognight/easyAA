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

  test('groups.viewer returns tagged statuses without throwing on bad ids or outsiders', async () => {
    const { t, owner, guest, stranger, group } = await setup()
    expect(
      await owner.query(api.groups.viewer, { groupId: 'not-a-convex-id' }),
    ).toEqual({ status: 'not_found' })
    expect(
      await t.query(api.groups.viewer, { groupId: group.groupId }),
    ).toEqual({ status: 'unauthenticated' })
    expect(
      await stranger.query(api.groups.viewer, { groupId: group.groupId }),
    ).toEqual({ status: 'forbidden' })

    const ownerView = await owner.query(api.groups.viewer, {
      groupId: group.groupId,
    })
    expect(ownerView.status).toBe('ok')
    if (ownerView.status === 'ok') {
      expect(ownerView.isOwner).toBe(true)
      expect(ownerView.group._id).toBe(group.groupId)
    }

    const guestView = await guest.query(api.groups.viewer, {
      groupId: group.groupId,
    })
    expect(guestView.status).toBe('ok')
    if (guestView.status === 'ok') {
      expect(guestView.isOwner).toBe(false)
      expect(guestView.member?.name).toBe('Guest')
    }
  })

  test('groups.create stores currency, uses profile name, and listMine includes joined groups', async () => {
    const { owner, guest, group } = await setup()
    const created = await owner.mutation(api.groups.create, {
      name: 'Tokyo Food Tour',
      currency: 'jpy',
    })
    const doc = await owner.query(api.groups.get, { groupId: created.groupId })
    expect(doc?.currency).toBe('JPY')

    const ownerMembers = await owner.query(api.members.list, {
      groupId: created.groupId,
    })
    expect(ownerMembers[0]?.name).toBe('Owner')

    // Guest did not own `group`, but joined it, so `listMine` includes it.
    const guestGroups = await guest.query(api.groups.listMine, {})
    expect(guestGroups.map((g) => g._id)).toEqual([group.groupId])
  })

  test('currency changes require an owner and an empty active group', async () => {
    const { owner, guest, group } = await setup()
    const groupId = group.groupId
    expect((await owner.query(api.groups.get, { groupId }))?.currency).toBe(
      'USD',
    )
    await expect(
      guest.mutation(api.groups.update, { groupId, currency: 'EUR' }),
    ).rejects.toThrow('owner')
    await expect(
      owner.mutation(api.groups.update, { groupId, currency: 'XYZ' }),
    ).rejects.toThrow('Unsupported')
    await owner.mutation(api.groups.update, { groupId, currency: ' eur ' })
    await owner.mutation(api.groups.setStatus, { groupId, status: 'ARCHIVED' })
    await expect(
      owner.mutation(api.groups.update, { groupId, currency: 'JPY' }),
    ).rejects.toThrow('archived')
    expect((await owner.query(api.groups.get, { groupId }))?.currency).toBe(
      'EUR',
    )
  })

  test('bills and retained payments independently lock currency without blocking renames', async () => {
    const { owner, group } = await setup()
    const groupId = group.groupId
    const billId = await owner.mutation(api.bills.create, {
      groupId,
      title: 'Lunch',
      amount: 10,
      category: 'FOOD',
      payerId: group.memberId,
      billDate: '2026-11-03',
    })
    const changeCurrency = () =>
      owner.mutation(api.groups.update, { groupId, currency: 'JPY' })
    await expect(changeCurrency()).rejects.toThrow('currency')
    await owner.mutation(api.groups.update, {
      groupId,
      name: 'Dinner',
      currency: 'usd',
    })
    await owner.mutation(api.settlements.plan, { groupId })
    const [transfer] = await owner.query(api.settlements.list, { groupId })
    await owner.mutation(api.settlements.markSettled, {
      settlementId: transfer._id,
    })
    await owner.mutation(api.bills.remove, { billId })
    await expect(changeCurrency()).rejects.toThrow('currency')
    expect(await owner.query(api.groups.get, { groupId })).toMatchObject({
      name: 'Dinner',
      currency: 'USD',
    })
  })

  test('legacy groups keep amounts unlabeled until the owner assigns a currency once', async () => {
    const { t, owner, guest, group } = await setup()
    const groupId = group.groupId
    await t.run((ctx) => ctx.db.patch(groupId, { currency: undefined }))
    await owner.mutation(api.bills.create, {
      groupId,
      title: 'Lunch',
      amount: 1500,
      category: 'FOOD',
      payerId: group.memberId,
      billDate: '2026-11-03',
    })
    await owner.mutation(api.groups.update, { groupId, name: 'Tokyo' })
    expect(
      (await owner.query(api.groups.get, { groupId }))?.currency,
    ).toBeUndefined()
    await expect(
      guest.mutation(api.groups.update, { groupId, currency: 'EUR' }),
    ).rejects.toThrow('owner')
    await owner.mutation(api.groups.update, { groupId, currency: 'JPY' })
    await expect(
      owner.mutation(api.groups.update, { groupId, currency: 'USD' }),
    ).rejects.toThrow('currency')
    expect((await guest.query(api.groups.get, { groupId }))?.currency).toBe(
      'JPY',
    )
    expect((await guest.query(api.bills.list, { groupId }))[0].amount).toBe(
      1500,
    )
  })

  test('members.add is owner-only, rejects duplicates and archived groups', async () => {
    const { owner, guest, group } = await setup()
    await expect(
      guest.mutation(api.members.add, { groupId: group.groupId, name: 'Erin' }),
    ).rejects.toThrow('owner')

    const added = await owner.mutation(api.members.add, {
      groupId: group.groupId,
      name: 'Erin',
    })
    expect(added.memberId).toBeTruthy()

    await expect(
      owner.mutation(api.members.add, { groupId: group.groupId, name: 'Erin' }),
    ).rejects.toThrow('taken')

    await owner.mutation(api.groups.setStatus, {
      groupId: group.groupId,
      status: 'ARCHIVED',
    })
    await expect(
      owner.mutation(api.members.add, {
        groupId: group.groupId,
        name: 'Frank',
      }),
    ).rejects.toThrow('archived')
  })
})

test('conversions and participant splits are verified before settlement', async () => {
  const { owner, group, member } = await setup()
  const { groupId, memberId: payerId } = group
  const other = await owner.mutation(api.groups.create, {
    name: 'Other',
    ownerName: 'Owner',
  })
  const exchange = { currency: 'EUR', original: 10, rate: 1.005 }
  const input = {
    groupId,
    payerId,
    amount: 10.05,
    exchange,
    title: 'Tickets',
    category: 'TICKETS' as const,
    billDate: '2026-12-20',
  }
  const guest = { memberId: member.memberId, weight: 1 }
  const split = { mode: 'selected' as const, entries: [guest] }
  const billId = await owner.mutation(api.bills.create, { ...input, split })
  expect(
    (await owner.query(api.settlements.preview, { groupId })).transfers,
  ).toEqual([
    { fromMemberId: member.memberId, toMemberId: payerId, amount: 10.05 },
  ])
  for (const entries of [
    [],
    [guest, guest],
    [{ memberId: other.memberId, weight: 1 }],
    [{ ...guest, weight: 2 }],
  ]) {
    await expect(
      owner.mutation(api.bills.update, {
        billId,
        split: { ...split, entries },
      }),
    ).rejects.toThrow()
  }
  await expect(
    owner.mutation(api.bills.update, {
      billId,
      split: { ...split, mode: 'percent' },
    }),
  ).rejects.toThrow()
  await expect(
    owner.mutation(api.bills.update, { billId, amount: 10 }),
  ).rejects.toThrow()
  for (const currency of ['USD', 'XYZ'])
    await expect(
      owner.mutation(api.bills.create, {
        ...input,
        exchange: { ...exchange, currency },
      }),
    ).rejects.toThrow()
  await owner.mutation(api.bills.update, {
    billId,
    split: null,
    exchange: null,
    amount: 10,
  })
  expect(
    (await owner.query(api.settlements.preview, { groupId })).transfers[0]
      .amount,
  ).toBe(5)
})
