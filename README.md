# EasyAA — Group Expense Sharing

A group expense-sharing web application for travel, dining, team events, and any group
activity where costs need to be split fairly.

Create a group, share a QR code, and let participants start recording expenses right away —
no registration required for members. The app tracks spending in real time, calculates the
equal (AA) share automatically, and produces a minimal-transfer settlement plan.

## Features

- **Instant group setup** — create a group and start tracking expenses immediately
- **QR code invitation** — members join by scanning a QR code
- **Anonymous participants** — no sign-up needed, just a display name
- **Real-time expense tracking and statistics**
- **Automatic AA (equal split) calculation**
- **Optimized settlement recommendations** — fewer, simpler transfers
- **Group archival** — closed groups become read-only for long-term record keeping

## Tech Stack

| Layer | Choice |
| --- | --- |
| Frontend | React |
| Backend | Convex |
| Authentication | Convex Auth |
| Charts | Recharts |
| UI | shadcn/ui + Tailwind CSS |

## User Roles

### Registered User (Group Owner)

Requires an authenticated account. Can create groups, manage members, remove members,
close/archive groups, and view analytics and settlement results.

### Anonymous User (Member)

No registration required. Joins through a QR code and provides a display name
(unique within the group).

Join flow:

```
Scan QR Code  →  Enter Display Name  →  Join Group
```

Anonymous members can create expenses, edit or delete their **own** expenses, and leave
the group.

## Group Management

A registered user creates a group. Each group automatically gets a unique invite code and a
QR code containing the join URL, e.g. `https://app.com/join/ABC123`.

```ts
Group {
  id: string;
  name: string;
  ownerId: string;
  inviteCode: string;
  qrCodeUrl: string;
  status: "ACTIVE" | "ARCHIVED";
  createdAt: Date;
  closedAt?: Date;
}
```

**Status**

- `ACTIVE` — add members, create/edit expenses, manage data
- `ARCHIVED` — view history, reports, and settlement results only; adding members and
  creating/editing/deleting expenses are disabled. The QR code still resolves, but opens the
  group in read-only mode.

## Member Management

```ts
Member {
  id: string;
  groupId: string;
  name: string;
  joinAt: Date;
  leftAt?: Date;
  status: "ACTIVE" | "LEFT";
}
```

Leaving a group is a soft delete (`status = "LEFT"`). Historical expense records,
settlement calculations, and statistics are always preserved.

The owner can view the member list, remove members (soft delete), and edit display names —
but cannot remove historical financial records.

## Expense Management

Built-in categories: Transportation, Accommodation, Food & Drinks, Tickets, Miscellaneous
(`CUSTOM` is reserved for future expansion).

```ts
Bill {
  id: string;
  groupId: string;

  title: string;
  amount: number;

  category: BillCategory;

  payerId: string;

  billDate: Date;

  note?: string;

  creatorId: string;

  createdAt: Date;
  updatedAt: Date;
}
```

## Sharing Model

The MVP supports **equal split (AA)** across all active members.

```
Accommodation cost: 4,000
Members:            4
Each member pays:   1,000
```

Planned enhancements: selected participants, weighted split, percentage-based split, and
custom allocation rules.

## Analytics and Reporting

- **Overview dashboard** — total expenses, number of bills, average expense per person, daily spending
- **Category analysis** — breakdown by category (pie chart)
- **Time-based analysis** — daily expense trend (line chart)
- **Member contribution analysis** — amount paid per member (bar chart)
- **Date filters** — all time, last 7 days, last 30 days, custom range

## AA Settlement Calculation

```
Total expense   = sum of all bills
Share per person = total expense / number of members
Net balance     = actual paid - expected share
```

Example: A paid 1000, B paid 500, C paid 0 → total 1500, share 500 each →
`A = +500, B = 0, C = -500`, so `C → A : 500`.

## Optimized Settlement Algorithm

Goal: minimize the number of transfers required to settle all balances.

1. Compute each member's net balance.
2. Split members into creditors (positive) and debtors (negative).
3. Greedily match the largest debtor with the largest creditor:

```
while debtors and creditors exist:
    payment = min(debtor_balance, creditor_balance)
    create transfer record
    update balances
```

Example — `A = +1000, B = +500, C = -300, D = -1200` settles in 3 transfers:

```
C → A : 300
D → A : 700
D → B : 500
```

This yields a near-optimal solution while staying simple and efficient — `O(n log n)`.

```ts
Settlement {
  fromMemberId: string;
  toMemberId: string;
  amount: number;
}
```

## Permission Model

| Capability | Owner | Member | Non-member |
| --- | --- | --- | --- |
| Create group | ✅ | — | — |
| Archive/close group | ✅ | — | — |
| Remove members | ✅ | — | — |
| Create expenses | ✅ | ✅ | — |
| Edit/delete own expenses | ✅ | ✅ | — |
| View analytics | ✅ | ✅ | — |
| View settlement results | ✅ | ✅ | — |
| Leave group | — | ✅ | — |
| Join group | — | — | ✅ |

## Data Model (Convex)

Collections: `groups`, `members`, `bills`, `settlements`, `auditLogs`.

```ts
groups      { _id, name, ownerId, inviteCode, status, createdAt, closedAt }
members     { _id, groupId, name, status, joinedAt, leftAt }
bills       { _id, groupId, title, amount, category, payerId, creatorId, billDate, note, createdAt }
settlements { fromMemberId, toMemberId, amount }
auditLogs   { ... }
```

## Page Structure

| Route | Page |
| --- | --- |
| `/` | Home |
| `/login` | Login |
| `/group/create` | Create Group |
| `/group/:id` | Group Dashboard |
| `/group/:id/bills` | Expense List |
| `/group/:id/stats` | Analytics |
| `/group/:id/settlement` | Settlement Results |
| `/group/:id/members` | Member Management |
| `/group/:id/archive` | Archived View |

## Roadmap

### P0 — Must Have

User registration and login, group creation, QR code invitation, anonymous joining, member
management, create/edit/delete expense records, category-based analytics, AA calculation,
optimized settlement calculation, group archival.

### P1 — Should Have

Selected participants per expense, weighted expense sharing, Excel export, PDF export,
audit logs, multi-currency support.

### P2 — Nice to Have

Receipt OCR, photo-based expense entry, AI spending insights, payment platform integration,
trip itinerary integration.

### Future Improvements

Multi-currency expenses with automatic exchange rate conversion, expense attachments
(receipt images), expense comments and discussions, duplicate expense detection, partial
settlement tracking, Excel/PDF export, PWA support, offline-first capability, shareable
settlement reports and payment QR codes.

## Core Differentiators

- Anonymous participation without registration
- QR-code-based group onboarding
- Automatic AA settlement calculation
- Minimal-transfer settlement optimization
- Archived read-only groups for long-term record keeping
