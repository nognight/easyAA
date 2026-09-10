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
}

export interface Bill {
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
