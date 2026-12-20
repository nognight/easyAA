import type { Exchange } from '../../shared/currency'
import type { Split } from '../../shared/expenses'
export type GroupStatus = 'ACTIVE' | 'ARCHIVED'
export type MemberStatus = 'ACTIVE' | 'LEFT'

export type BillCategory =
  | 'TRANSPORTATION'
  | 'ACCOMMODATION'
  | 'FOOD'
  | 'TICKETS'
  | 'MISC'

export interface Group {
  id: string
  name: string
  ownerId: string
  inviteCode: string
  qrCodeUrl: string
  currency?: string
  status: GroupStatus
  createdAt: string
  closedAt?: string
}

export interface Member {
  id: string
  groupId: string
  name: string
  joinedAt: string
  leftAt?: string
  status: MemberStatus
  userId?: string
}

export interface Bill {
  split?: Split | null
  exchange?: Exchange | null
  id: string
  groupId: string
  title: string
  amount: number
  category: BillCategory
  payerId: string
  billDate: string
  note?: string
  creatorId: string
  createdAt: string
  updatedAt: string
}

export interface Settlement {
  fromMemberId: string
  toMemberId: string
  amount: number
}

export type SettlementStatus = 'PENDING' | 'SETTLED'

export interface PersistedSettlement extends Settlement {
  id: string
  groupId: string
  status: SettlementStatus
  createdAt: string
}

export type AuditActorType = 'OWNER' | 'MEMBER' | 'SYSTEM'

export interface AuditLogEntry {
  id: string
  groupId: string
  actorId?: string
  actorType: AuditActorType
  action: string
  targetTable?: string
  targetId?: string
  payload?: unknown
  createdAt: number
  expiresAt: number
}
