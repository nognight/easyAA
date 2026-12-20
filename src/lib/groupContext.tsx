import { useMutation, useQuery } from 'convex/react'
import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { mockBills, mockGroup, mockMembers } from '~/data/mock'
import { useLocale } from '~/hooks/useLocale'
import { hasConvex } from '~/lib/convex'
import { buildJoinUrl } from '~/lib/qr'
import {
  type Balance,
  computeBalances,
  computeSettlement,
} from '~/lib/settlement'
import type {
  Bill,
  BillCategory,
  Group,
  GroupStatus,
  Member,
  PersistedSettlement,
  Settlement,
} from '~/lib/types'
import { api } from '../../convex/_generated/api'
import type { Id } from '../../convex/_generated/dataModel'
import type { Split } from '../../shared/expenses'

export type GroupLoadStatus =
  | 'loading'
  | 'ready'
  | 'not_found'
  | 'unauthenticated'
  | 'forbidden'

export interface CreateBillInput extends Pick<Bill, 'split' | 'exchange'> {
  title: string
  amount: number
  category: BillCategory
  payerId: string
  billDate: string
  note?: string
}

export interface UpdateBillInput extends Pick<Bill, 'split' | 'exchange'> {
  title?: string
  amount?: number
  category?: BillCategory
  payerId?: string
  billDate?: string
  note?: string
}

export interface GroupContextValue {
  status: GroupLoadStatus
  isDemo: boolean
  group: Group | null
  members: Member[]
  activeMembers: Member[]
  bills: Bill[]
  balances: Balance[]
  previewTransfers: Settlement[]
  memberNames: Map<string, string>
  settlements: PersistedSettlement[]
  currentMember: Member | null
  isOwner: boolean
  isArchived: boolean
  currency: string | null
  createBill: (input: CreateBillInput) => Promise<void>
  updateBill: (billId: string, patch: UpdateBillInput) => Promise<void>
  removeBill: (billId: string) => Promise<void>
  addMember: (name: string) => Promise<void>
  renameMember: (memberId: string, name: string) => Promise<void>
  removeMember: (memberId: string) => Promise<void>
  leaveGroup: (memberId: string) => Promise<void>
  planSettlements: () => Promise<number>
  markSettled: (settlementId: string) => Promise<void>
  updateGroup: (patch: {
    name?: string
    currency?: string
    qrCodeUrl?: string
  }) => Promise<void>
  setGroupStatus: (status: GroupStatus) => Promise<void>
}

const GroupContext = createContext<GroupContextValue | null>(null)

export function useGroupData(): GroupContextValue {
  const value = useContext(GroupContext)
  if (value === null) {
    throw new Error('useGroupData must be called inside GroupProvider')
  }
  return value
}

export function GroupProvider({
  groupId,
  children,
}: {
  groupId: string
  children: ReactNode
}) {
  if (!hasConvex) {
    return <DemoGroupProvider groupId={groupId}>{children}</DemoGroupProvider>
  }
  return <ConvexGroupProvider groupId={groupId}>{children}</ConvexGroupProvider>
}

function DemoGroupProvider({
  groupId,
  children,
}: {
  groupId: string
  children: ReactNode
}) {
  const { currency: localeCurrency } = useLocale()
  const [group, setGroup] = useState<Group>(() => ({
    ...mockGroup,
    id: groupId,
  }))
  const [members, setMembers] = useState<Member[]>(() => mockMembers)
  const [bills, setBills] = useState<Bill[]>(() => mockBills)
  const [settlements, setSettlements] = useState<PersistedSettlement[]>([])

  const value = useMemo<GroupContextValue>(() => {
    const activeMembers = members.filter((m) => m.status === 'ACTIVE')
    const balances = computeBalances(bills, members)
    const { transfers: previewTransfers, names: memberNames } =
      computeSettlement(balances)
    for (const member of members) {
      if (!memberNames.has(member.id)) {
        memberNames.set(member.id, member.name)
      }
    }

    return {
      status: 'ready',
      isDemo: true,
      group,
      members,
      activeMembers,
      bills,
      balances,
      previewTransfers,
      memberNames,
      settlements,
      currentMember: members[0] ?? null,
      isOwner: true,
      isArchived: group.status === 'ARCHIVED',
      currency: group.currency ?? localeCurrency,
      createBill: async (input) => {
        if (input.exchange && !group.currency)
          setGroup((prev) => ({ ...prev, currency: localeCurrency }))
        const now = new Date().toISOString()
        const bill: Bill = {
          id: `b_${Date.now()}`,
          groupId,
          title: input.title.trim(),
          split: input.split,
          exchange: input.exchange,
          amount: input.amount,
          category: input.category,
          payerId: input.payerId,
          billDate: input.billDate,
          note: input.note?.trim() || undefined,
          creatorId: members[0]?.id ?? input.payerId,
          createdAt: now,
          updatedAt: now,
        }
        setBills((prev) => [...prev, bill])
      },
      updateBill: async (billId, patch) => {
        if (patch.exchange && !group.currency)
          setGroup((prev) => ({ ...prev, currency: localeCurrency }))
        setBills((prev) =>
          prev.map((bill) =>
            bill.id === billId
              ? {
                  ...bill,
                  ...patch,
                  title:
                    patch.title !== undefined ? patch.title.trim() : bill.title,
                  note:
                    patch.note !== undefined
                      ? patch.note.trim() || undefined
                      : bill.note,
                  updatedAt: new Date().toISOString(),
                }
              : bill,
          ),
        )
      },
      removeBill: async (billId) => {
        setBills((prev) => prev.filter((bill) => bill.id !== billId))
      },
      addMember: async (name) => {
        const trimmed = name.trim()
        if (members.some((m) => m.name === trimmed)) {
          throw new Error('That display name is already taken in this group')
        }
        const next: Member = {
          id: `m_${Date.now()}`,
          groupId,
          name: trimmed,
          joinedAt: new Date().toISOString(),
          status: 'ACTIVE',
        }
        setMembers((prev) => [...prev, next])
      },
      renameMember: async (memberId, name) => {
        const trimmed = name.trim()
        if (members.some((m) => m.id !== memberId && m.name === trimmed)) {
          throw new Error('That display name is already taken in this group')
        }
        setMembers((prev) =>
          prev.map((m) => (m.id === memberId ? { ...m, name: trimmed } : m)),
        )
      },
      removeMember: async (memberId) => {
        setMembers((prev) =>
          prev.map((m) =>
            m.id === memberId
              ? { ...m, status: 'LEFT', leftAt: new Date().toISOString() }
              : m,
          ),
        )
      },
      leaveGroup: async (memberId) => {
        setMembers((prev) =>
          prev.map((m) =>
            m.id === memberId
              ? { ...m, status: 'LEFT', leftAt: new Date().toISOString() }
              : m,
          ),
        )
      },
      planSettlements: async () => {
        const now = new Date().toISOString()
        const planned: PersistedSettlement[] = previewTransfers.map((t, i) => ({
          ...t,
          id: `s_${Date.now()}_${i}`,
          groupId,
          status: 'PENDING',
          createdAt: now,
        }))
        setSettlements((prev) => [
          ...prev.filter((s) => s.status === 'SETTLED'),
          ...planned,
        ])
        return planned.length
      },
      markSettled: async (settlementId) => {
        setSettlements((prev) =>
          prev.map((s) =>
            s.id === settlementId ? { ...s, status: 'SETTLED' } : s,
          ),
        )
      },
      updateGroup: async (patch) => {
        setGroup((prev) => ({
          ...prev,
          ...(patch.name !== undefined ? { name: patch.name.trim() } : {}),
          ...(patch.currency !== undefined ? { currency: patch.currency } : {}),
          ...(patch.qrCodeUrl !== undefined
            ? { qrCodeUrl: patch.qrCodeUrl }
            : {}),
        }))
      },
      setGroupStatus: async (nextStatus) => {
        setGroup((prev) => ({
          ...prev,
          status: nextStatus,
          closedAt:
            nextStatus === 'ARCHIVED' ? new Date().toISOString() : undefined,
        }))
      },
    }
  }, [bills, group, groupId, localeCurrency, members, settlements])

  return <GroupContext.Provider value={value}>{children}</GroupContext.Provider>
}

function ConvexGroupProvider({
  groupId,
  children,
}: {
  groupId: string
  children: ReactNode
}) {
  const viewer = useQuery(api.groups.viewer, { groupId })

  const resolvedGroupId =
    viewer?.status === 'ok' ? (viewer.group._id as Id<'groups'>) : null

  const memberDocs = useQuery(
    api.members.list,
    resolvedGroupId ? { groupId: resolvedGroupId } : 'skip',
  )
  const billDocs = useQuery(
    api.bills.list,
    resolvedGroupId ? { groupId: resolvedGroupId } : 'skip',
  )
  const preview = useQuery(
    api.settlements.preview,
    resolvedGroupId ? { groupId: resolvedGroupId } : 'skip',
  )
  const settlementDocs = useQuery(
    api.settlements.list,
    resolvedGroupId ? { groupId: resolvedGroupId } : 'skip',
  )

  const createBillMutation = useMutation(api.bills.create)
  const updateBillMutation = useMutation(api.bills.update)
  const removeBillMutation = useMutation(api.bills.remove)
  const addMemberMutation = useMutation(api.members.add)
  const renameMemberMutation = useMutation(api.members.rename)
  const removeMemberMutation = useMutation(api.members.remove)
  const leaveMemberMutation = useMutation(api.members.leave)
  const planSettlementMutation = useMutation(api.settlements.plan)
  const markSettledMutation = useMutation(api.settlements.markSettled)
  const updateGroupMutation = useMutation(api.groups.update)
  const setStatusMutation = useMutation(api.groups.setStatus)

  // Lazily persist the QR join URL for legacy groups created without one.
  const persistedQrRef = useRef<string | null>(null)
  useEffect(() => {
    if (viewer?.status !== 'ok') return
    if (!viewer.isOwner || viewer.group.qrCodeUrl) return
    if (persistedQrRef.current === viewer.group._id) return
    persistedQrRef.current = viewer.group._id
    const qrCodeUrl = buildJoinUrl(viewer.group.inviteCode)
    void updateGroupMutation({
      groupId: viewer.group._id,
      qrCodeUrl,
    }).catch(() => {
      persistedQrRef.current = null
    })
  }, [updateGroupMutation, viewer])

  const value = useMemo<GroupContextValue>(() => {
    const emptyHandlers = {
      createBill: async () => {},
      updateBill: async () => {},
      removeBill: async () => {},
      addMember: async () => {},
      renameMember: async () => {},
      removeMember: async () => {},
      leaveGroup: async () => {},
      planSettlements: async () => 0,
      markSettled: async () => {},
      updateGroup: async () => {},
      setGroupStatus: async () => {},
    }

    if (viewer === undefined) {
      return {
        status: 'loading',
        isDemo: false,
        group: null,
        members: [],
        activeMembers: [],
        bills: [],
        balances: [],
        previewTransfers: [],
        memberNames: new Map(),
        settlements: [],
        currentMember: null,
        isOwner: false,
        isArchived: false,
        currency: null,
        ...emptyHandlers,
      }
    }

    if (viewer.status !== 'ok') {
      return {
        status: viewer.status,
        isDemo: false,
        group: null,
        members: [],
        activeMembers: [],
        bills: [],
        balances: [],
        previewTransfers: [],
        memberNames: new Map(),
        settlements: [],
        currentMember: null,
        isOwner: false,
        isArchived: false,
        currency: null,
        ...emptyHandlers,
      }
    }

    const groupDoc = viewer.group
    const group: Group = {
      id: groupDoc._id,
      name: groupDoc.name,
      ownerId: groupDoc.ownerId,
      inviteCode: groupDoc.inviteCode,
      qrCodeUrl: groupDoc.qrCodeUrl ?? buildJoinUrl(groupDoc.inviteCode),
      currency: groupDoc.currency,
      status: groupDoc.status,
      createdAt: new Date(groupDoc.createdAt).toISOString(),
      closedAt:
        groupDoc.closedAt !== undefined
          ? new Date(groupDoc.closedAt).toISOString()
          : undefined,
    }

    const queriesReady =
      memberDocs !== undefined &&
      billDocs !== undefined &&
      preview !== undefined &&
      settlementDocs !== undefined

    const members: Member[] = (memberDocs ?? []).map((doc) => ({
      id: doc._id,
      groupId: doc.groupId,
      name: doc.name,
      joinedAt: new Date(doc.joinedAt).toISOString(),
      leftAt:
        doc.leftAt !== undefined
          ? new Date(doc.leftAt).toISOString()
          : undefined,
      status: doc.status,
      userId: doc.userId,
    }))

    const activeMembers = members.filter((m) => m.status === 'ACTIVE')

    const bills: Bill[] = (billDocs ?? []).map((doc) => ({
      id: doc._id,
      groupId: doc.groupId,
      title: doc.title,
      split: doc.split,
      exchange: doc.exchange,
      amount: doc.amount,
      category: doc.category,
      payerId: doc.payerId,
      billDate: doc.billDate,
      note: doc.note,
      creatorId: doc.creatorId,
      createdAt: new Date(doc.createdAt).toISOString(),
      updatedAt: new Date(doc.updatedAt).toISOString(),
    }))

    const balances: Balance[] = preview?.balances ?? []
    const previewTransfers: Settlement[] = preview?.transfers ?? []
    const memberNames = new Map<string, string>(
      Object.entries(preview?.names ?? {}),
    )
    for (const member of members) {
      if (!memberNames.has(member.id)) {
        memberNames.set(member.id, member.name)
      }
    }

    const settlements: PersistedSettlement[] = (settlementDocs ?? []).map(
      (doc) => ({
        id: doc._id,
        groupId: doc.groupId,
        fromMemberId: doc.fromMemberId,
        toMemberId: doc.toMemberId,
        amount: doc.amount,
        status: doc.status ?? 'PENDING',
        createdAt: new Date(doc.createdAt).toISOString(),
      }),
    )

    const currentMember: Member | null = viewer.member
      ? {
          id: viewer.member._id,
          groupId: viewer.member.groupId,
          name: viewer.member.name,
          joinedAt: new Date(viewer.member.joinedAt).toISOString(),
          leftAt:
            viewer.member.leftAt !== undefined
              ? new Date(viewer.member.leftAt).toISOString()
              : undefined,
          status: viewer.member.status,
          userId: viewer.member.userId,
        }
      : null

    const typedGroupId = groupDoc._id

    return {
      status: queriesReady ? 'ready' : 'loading',
      isDemo: false,
      group,
      members,
      activeMembers,
      bills,
      balances,
      previewTransfers,
      memberNames,
      settlements,
      currentMember,
      isOwner: viewer.isOwner,
      isArchived: group.status === 'ARCHIVED',
      currency: group.currency ?? null,
      createBill: async (input) => {
        await createBillMutation({
          groupId: typedGroupId,
          title: input.title,
          split: input.split as Split<Id<'members'>> | null | undefined,
          exchange: input.exchange,
          amount: input.amount,
          category: input.category,
          payerId: input.payerId as Id<'members'>,
          billDate: input.billDate,
          note: input.note,
        })
      },
      updateBill: async (billId, patch) => {
        await updateBillMutation({
          billId: billId as Id<'bills'>,
          ...(patch.title !== undefined ? { title: patch.title } : {}),
          split: patch.split as Split<Id<'members'>> | null | undefined,
          exchange: patch.exchange,
          ...(patch.amount !== undefined ? { amount: patch.amount } : {}),
          ...(patch.category !== undefined ? { category: patch.category } : {}),
          ...(patch.payerId !== undefined
            ? { payerId: patch.payerId as Id<'members'> }
            : {}),
          ...(patch.billDate !== undefined ? { billDate: patch.billDate } : {}),
          ...(patch.note !== undefined ? { note: patch.note } : {}),
        })
      },
      removeBill: async (billId) => {
        await removeBillMutation({ billId: billId as Id<'bills'> })
      },
      addMember: async (name) => {
        await addMemberMutation({ groupId: typedGroupId, name })
      },
      renameMember: async (memberId, name) => {
        await renameMemberMutation({
          memberId: memberId as Id<'members'>,
          name,
        })
      },
      removeMember: async (memberId) => {
        await removeMemberMutation({ memberId: memberId as Id<'members'> })
      },
      leaveGroup: async (memberId) => {
        await leaveMemberMutation({ memberId: memberId as Id<'members'> })
      },
      planSettlements: async () => {
        return await planSettlementMutation({ groupId: typedGroupId })
      },
      markSettled: async (settlementId) => {
        await markSettledMutation({
          settlementId: settlementId as Id<'settlements'>,
        })
      },
      updateGroup: async (patch) => {
        await updateGroupMutation({
          groupId: typedGroupId,
          ...patch,
        })
      },
      setGroupStatus: async (nextStatus) => {
        await setStatusMutation({
          groupId: typedGroupId,
          status: nextStatus,
        })
      },
    }
  }, [
    addMemberMutation,
    billDocs,
    createBillMutation,
    leaveMemberMutation,
    markSettledMutation,
    memberDocs,
    planSettlementMutation,
    preview,
    removeBillMutation,
    removeMemberMutation,
    renameMemberMutation,
    setStatusMutation,
    settlementDocs,
    updateBillMutation,
    updateGroupMutation,
    viewer,
  ])

  return <GroupContext.Provider value={value}>{children}</GroupContext.Provider>
}
