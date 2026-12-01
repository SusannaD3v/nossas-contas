# Design Document: Controle de Gastos Compartilhados (Susanna & Pietrah)

**Date:** 2026-12-01  
**Status:** Approved  
**Scope:** Full Project (Next.js App Router + MongoDB + Vercel)

---

## 1. Intent & Why

Susanna and Pietrah are sisters who share recurring and day-to-day expenses — for example, a shared car repair paid in installments on Pietrah's credit card (where Susanna owes half every month until the installments end), or meals out where Susanna pays on her card and Pietrah reimburses her at the end of the month.

Today, tracking who paid what, keeping up with active installments across months, and reconciling totals on a monthly settlement day is error-prone and tedious. They want a lightweight, mobile-first web app exclusively for the two of them that makes logging a shared expense effortless and gives complete clarity on who owes whom each month, with a detailed statement explaining every cent.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- **Frictionless access without email/password login:** Protect the app with a single shared 4-digit PIN, then let the user pick who is using the app (**Susanna** or **Pietrah**) to view everything from their perspective.
- **Clear two-way monthly balance:** Show separately (1) what the other sister owes me and (2) what I owe the other sister for the selected calendar month.
- **Optional offsetting ("Abater"):** Allow toggling/applying mutual offsetting so they can either pay each side separately or offset the two totals and settle only the net difference.
- **Fast expense logging (installments & single):** Ask whether an expense is an installment plan (`parcelamento`). If yes, accept the **installment amount** and **number of installments** (plus starting month) and automatically populate all future months. If no, record a single expense for that month.
- **Transparent statement ("Extrato"):** Provide a dedicated statement view listing every expense/installment that makes up the month's totals, with who paid, split type, installment progress (`2/6`), and amounts.
- **Calendar-month organization with configurable settlement day:** Group expenses by calendar month (`YYYY-MM`, day 1 through last day of the month) and display a configurable monthly settlement day (e.g., day 10) as a reminder.

### Non-Goals
- **No individual/personal expenses:** Personal daily spending that does not involve the other sister must not enter the system.
- **No custom split amounts or percentages:** Only **50/50** and **100% da outra** are supported.
- **No multi-group / multi-user management:** Fixed to two people (`susanna` and `pietrah`).
- **No bank/credit-card integrations or automatic Pix payments:** Recording and marking settlements as paid is manual.

### Anti-Goals (What Would Make This a Failure)
- Feeling heavy or slow on a phone when trying to log a lunch right after paying.
- Ambiguous numbers where a user cannot immediately trace *why* they owe R$ X (every real on the summary must map directly to items in the statement).
- Floating-point rounding errors (e.g., `R$ 125.00000001`) or losing historical closed months when editing future installments.

---

## 3. Constraints & Technical Stack

Follows the user's global engineering standard (`GEMINI.md`):
- **Core Stack:** TypeScript (`strict: true`, `@/*` path alias), Next.js (App Router) + React, `pnpm`, deployed on **Vercel**.
- **UI & Forms:** Tailwind CSS + `shadcn/ui` (Radix UI primitives in `components/ui/`, `lucide-react`, `cn()` in `lib/utils.ts`), `sonner` for toasts, `react-hook-form` + `zod` (`@hookform/resolvers`) with schemas and `z.infer` types centralized in `lib/validation/`.
- **Database:** **MongoDB** (Atlas or compatible) using the official `mongodb` Node.js driver, centralized in `lib/db.ts` with a serverless-safe cached `MongoClient` (safe across Vercel serverless invocations and local Next.js hot reloads).
- **Access Control (App-specific override of NextAuth):** Because the user explicitly chose **no login** + a **shared 4-digit PIN**, NextAuth is omitted in favor of a lightweight server-side PIN verification endpoint (`POST /api/auth/pin`) that validates against `process.env.APP_PIN` and sets an `HttpOnly`, `SameSite=Lax`, HMAC-SHA256 signed session cookie (using `process.env.SESSION_SECRET`), checked by a centralized guard in `lib/auth-utils.ts` (`requirePinSession`) on all API routes and Next.js middleware/layout.
- **Currency & Locale:** Brazilian Real (`BRL`, `R$ 1.234,56`), Portuguese (`pt-BR`), dates in `America/Sao_Paulo` context. All monetary values stored as **integer cents** (`number`).

---

## 4. Approaches Considered

### Approach 1 — Materialized Monthly Entries *(Selected)*
- Each purchase is saved in `expenses` and immediately generates its corresponding monthly documents in `entries` (`1` document for a single expense, or `N` documents labeled `1/N..N/N` stamped with `month: "YYYY-MM"` for installments).
- Monthly settlements are recorded in `settlements`, referencing the month and direction (`susanna_to_pietrah`, `pietrah_to_susanna`, or `offset` covering both).
- **Trade-offs:** Instant, trivial queries for monthly summaries, statements, and future-month previews; individual installments can be edited, settled, or deleted without corrupting past closed months. Deleting or editing an entire installment series updates all linked `entries` by `expenseId` (indexed).

### Approach 2 — Dynamic Calculation on Read *(Rejected)*
- Store only `expenses` with `startMonth` and `installmentCount`, computing which expenses fall into a requested month at query time.
- **Trade-offs:** Fewer documents in MongoDB, but real-world exceptions (settling one side of a month, deleting/adjusting a single installment, preserving immutable closed months) require complex override tables and brittle read-time math.

**Decision:** Approach 1 was selected by the user for reliability, clean statement queries, and safe monthly history.

---

## 5. Functional Design (User Decisions & Builder Calls)

### 5.1 Access Flow (PIN + Profile Selection)
1. **PIN Gate (`/pin`):**
   - If the browser does not have a valid signed PIN cookie, redirect to `/pin`.
   - 4-digit numeric PIN input. Verified via `POST /api/auth/pin` against `process.env.APP_PIN` (constant-time comparison).
   - Valid PIN sets a long-lived `HttpOnly` signed cookie (e.g., 90 days) so the sisters don't re-enter it every day.
   - Basic rate limiting / brute-force delay (builder's call on implementation).
2. **Profile Selector (`/` when no profile is active, or switcher in header):**
   - Two clear profile cards: **Susanna** and **Pietrah**.
   - Selection is stored in `localStorage` (and/or a non-sensitive preference cookie) so returning visits open directly into that sister's dashboard, with a 1-tap profile switch in the top bar.

### 5.2 Core Concepts & Math
- **Users (fixed enum):** `'susanna' | 'pietrah'`.
- **Payer (`paidBy`):** Who paid on their card/account (`'susanna'` or `'pietrah'`). Defaults to the currently selected sister, changeable in the form.
- **Owed By (`owedBy`):** Always the *other* sister.
- **Split Type (`splitType`):**
  - `'split_50_50'` (default): `owedAmountCents = Math.round(totalAmountCents / 2)`. *(Builder call: `Math.round` for odd-cent splits, e.g., R$ 10,01 → R$ 5,01 owed; documented clearly in UI preview.)*
  - `'full_other'`: `owedAmountCents = totalAmountCents` (100% paid for the other sister).
- **Installments (`isInstallment: true`):**
  - User enters: **Valor da parcela** (`installmentAmountCents`), **Quantidade de parcelas** (`installmentCount`, integer `2..60`), and **Mês da 1ª parcela** (`startMonth: "YYYY-MM"`, defaulting to current month).
  - Live preview in the form shows: `N x R$ [parcela] = R$ [total]` and `Valor mensal devido por [outra]: R$ [owedAmountCents]`.
  - On submit, creates 1 `expenses` document + `N` `entries` documents for consecutive calendar months (`startMonth`, `startMonth + 1`, ..., `startMonth + N - 1`), each tagged with `installmentNumber` (`1..N`) and `installmentTotal` (`N`).
- **Single Expenses (`isInstallment: false`):**
  - User enters: **Valor** (`totalAmountCents`), **Data** (`date`, defaulting to today, which determines `month: "YYYY-MM"`), **Descrição**, optional **Categoria**, **Quem pagou**, and **Divisão** (`50/50` or `100% da outra`).
  - Creates 1 `expenses` document + 1 `entries` document for that `month`.

### 5.3 Monthly Summary & Optional Offsetting (Dashboard `/`)
- **Month Navigator:** Previous / Current / Next month selector (`< Dezembro 2026 >`) allowing inspection of past months and upcoming installment months.
- **Settlement Day Reminder:** Displays the configured settlement day (e.g., *"Dia de acerto: todo dia 10"*), editable in a quick settings dialog (`PATCH /api/settings`).
- **Two Separate Balance Cards (perspective of active sister `me` vs `other`):**
  1. **`[Other] te deve`:** Sum of `owedAmountCents` of all **unsettled** entries in `month` where `paidBy === me`.
  2. **`Você deve pra [Other]`:** Sum of `owedAmountCents` of all **unsettled** entries in `month` where `paidBy === other`.
  - Also shows already-settled amounts for the month (subtle secondary line) if part or all of the month is already settled.
- **Optional Offsetting ("Abater gastos"):**
  - When both cards have unsettled amounts `> 0`, display an optional toggle/panel **"Abater valores deste mês"**.
  - Turning it on calculates the net difference (`net = otherOwesMe - iOweOther`):
    - If `net > 0`: *"[Other] paga R$ X pra você"*
    - If `net < 0`: *"Você paga R$ X pra [Other]"*
    - If `net === 0`: *"Empatado! Nenhuma precisa transferir nada."*
  - **Settlement Actions:**
    - **Separate mode:** Individual action on each card — *"Marcar como recebido"* (settles `other → me` entries for that month) or *"Marcar como pago"* (settles `me → other` entries for that month).
    - **Offset mode:** Single action *"Confirmar abatimento e quitar mês"* — marks **all** unsettled entries in both directions for that month as settled via a single `offset` settlement record.
    - **Undo settlement:** In the month's settlement badge/history, allow undoing a settlement (`DELETE /api/settlements/[id]`), which reverts its linked entries back to unsettled (in case of accidental click).

### 5.4 Expense Form (`/novo` or Modal/Drawer + dedicated route)
- Accessible via prominent primary CTA ("+ Novo gasto") from any screen.
- Step/toggle at the top: **À vista** vs **Parcelado**.
- Fields adapt cleanly:
  - Common: Descrição, Quem pagou (`Susanna` / `Pietrah`), Divisão (`50/50` / `100% da outra`), Categoria (optional: `Carro`, `Alimentação`, `Casa`, `Lazer`, `Outros`).
  - À vista: Valor (R$), Data.
  - Parcelado: Valor da parcela (R$), Quantidade de parcelas, Mês da 1ª parcela.
- Live calculation summary before submitting.

### 5.5 Statement Screen (`/extrato`)
- Shares the same Month Navigator (`YYYY-MM`) as the Dashboard (synced via URL query `?month=2026-12` so deep-linking and back navigation stay consistent).
- Shows a compact summary strip at the top matching the Dashboard totals, followed by the full itemized list of `entries` for that month.
- Each row displays:
  - Description + optional category badge
  - Installment badge if applicable (e.g., `2/6`)
  - Date (for single) or month reference
  - Who paid (`Pago por Susanna` / `Pago por Pietrah`) & split badge (`50/50` or `100%`)
  - Total value & owed amount (highlighted by direction: incoming vs outgoing for active sister)
  - Status badge (`Pendente` / `Quitado` / `Abatido`)
- **Filters:** All / O que ela me deve / O que eu devo; All / Parcelados / À vista; All / Pendentes / Quitados.
- **Edit & Delete:**
  - Single entry: edit fields or delete (removes both `entry` and parent `expense`).
  - Installment entry: delete prompts choice — *"Excluir só esta parcela"* vs *"Excluir parcelamento inteiro (todas as parcelas pendentes)"* (settled historical installments are preserved or explicitly warned). Editing an installment entry allows editing just that installment's description/amount/category.

---

## 6. Data Model (MongoDB Collections)

### `expenses` (parent purchase metadata)
```ts
{
  _id: ObjectId,
  description: string,
  category?: string,
  paidBy: 'susanna' | 'pietrah',
  owedBy: 'susanna' | 'pietrah',
  splitType: 'split_50_50' | 'full_other',
  isInstallment: boolean,
  installmentCount: number,        // 1 for single, 2..60 for installment
  installmentAmountCents: number,  // per-installment full value in cents
  totalAmountCents: number,        // installmentAmountCents * installmentCount
  startMonth: string,              // "YYYY-MM"
  purchaseDate: string,            // "YYYY-MM-DD"
  createdAt: Date,
  updatedAt: Date
}
```

### `entries` (materialized monthly ledger items — source of truth for summaries & statements)
```ts
{
  _id: ObjectId,
  expenseId: ObjectId,             // references expenses._id
  month: string,                   // "YYYY-MM" (indexed)
  date: string,                    // "YYYY-MM-DD"
  description: string,
  category?: string,
  paidBy: 'susanna' | 'pietrah',
  owedBy: 'susanna' | 'pietrah',
  splitType: 'split_50_50' | 'full_other',
  isInstallment: boolean,
  installmentNumber: number,       // 1..N (1 for single)
  installmentTotal: number,        // N (1 for single)
  totalAmountCents: number,        // full value of this installment/expense
  owedAmountCents: number,         // amount owedBy owes paidBy for this entry
  settlementId: ObjectId | null,   // null = unsettled; ObjectId = settled
  settledAt: Date | null,
  createdAt: Date,
  updatedAt: Date
}
```
**Indexes:** `{ month: 1, createdAt: -1 }`, `{ expenseId: 1 }`, `{ settlementId: 1 }`.

### `settlements` (monthly payment / offset records)
```ts
{
  _id: ObjectId,
  month: string,                   // "YYYY-MM" (indexed)
  mode: 'separate' | 'offset',
  direction: 'susanna_to_pietrah' | 'pietrah_to_susanna' | 'even',
  susannaOwedCents: number,        // snapshot of what Susanna owed Pietrah in this settlement
  pietrahOwedCents: number,        // snapshot of what Pietrah owed Susanna in this settlement
  netAmountCents: number,          // actual amount settled (abs difference if offset, or single-side total if separate)
  settledBy: 'susanna' | 'pietrah',// active profile that confirmed
  createdAt: Date
}
```

### `settings` (singleton app configuration)
```ts
{
  _id: 'app_settings',
  settlementDay: number,           // 1..28, default 10
  updatedAt: Date
}
```

---

## 7. Folder Structure & API Routes

```text
app/
├── layout.tsx                     # Root layout, fonts, Toaster, ProfileProvider
├── page.tsx                       # Dashboard (Resumo do mês + Abater + Quitar)
├── pin/
│   └── page.tsx                   # 4-digit PIN gate
├── novo/
│   ├── page.tsx                   # New expense / installment page
│   └── components/
│       └── expense-form.tsx
├── extrato/
│   ├── page.tsx                   # Detailed monthly statement
│   ├── loading.tsx
│   └── components/
│       ├── statement-list.tsx
│       └── edit-entry-dialog.tsx
└── api/
    ├── auth/
    │   ├── pin/route.ts           # POST verify PIN (sets cookie), DELETE logout
    │   └── status/route.ts        # GET check if PIN session is valid
    ├── dashboard/route.ts         # GET monthly summary, unsettled/settled totals, settlements
    ├── expenses/
    │   ├── route.ts               # POST create expense + materialized entries
    │   └── [id]/route.ts          # DELETE entire expense (pending entries)
    ├── entries/
    │   ├── route.ts               # GET list entries by ?month=YYYY-MM (+ filters)
    │   └── [id]/route.ts          # PATCH edit single entry, DELETE single entry
    ├── settlements/
    │   ├── route.ts               # POST settle separate or offset for a month
    │   └── [id]/route.ts          # DELETE undo settlement & reopen linked entries
    └── settings/route.ts          # GET / PATCH settlementDay
components/
├── ui/                            # shadcn/ui primitives
├── profile-provider.tsx           # Active sister context (Susanna / Pietrah)
├── profile-selector.tsx           # Full-screen initial picker & header switcher
├── app-shell.tsx                  # Mobile bottom nav + desktop top bar
└── month-navigator.tsx            # Reusable < Mês Ano > navigator
lib/
├── db.ts                          # Serverless-safe cached MongoClient + typed collections + index init
├── auth-utils.ts                  # HMAC cookie signing/verification + requirePinSession()
├── money.ts                       # Centavo formatting (BRL) & split math helpers
├── utils.ts                       # cn() helper
└── validation/
    ├── auth.ts                    # PIN schema
    ├── expense.ts                 # Single & installment creation/edit schemas
    ├── settlement.ts              # Settlement creation schema
    └── settings.ts                # Settings schema
```

---

## 8. Environment Variables

- `MONGODB_URI` — MongoDB Atlas connection string
- `MONGODB_DB` — Database name (default: `gastos_irmas`)
- `APP_PIN` — Shared 4-digit PIN (e.g. `1234`)
- `SESSION_SECRET` — Secret key for signing the PIN session cookie

---

## 9. Left to the Builder

- Visual design system, typography, color palette, and responsive polish (applying `ui-taste` standards — clean, warm, mobile-first, zero clutter).
- Exact category presets and icons (e.g., Carro, Alimentação, Casa, Compras, Lazer, Outros).
- Brute-force delay / rate limiting details on `POST /api/auth/pin`.
- Empty states, loading skeletons, and confirmation dialogs copy in natural Brazilian Portuguese.
