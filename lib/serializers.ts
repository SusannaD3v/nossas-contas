import type { EntryDoc, SettlementDoc } from "./db";
import type { EntryDTO, SettlementDTO } from "./types";

export function serializeEntry(doc: EntryDoc): EntryDTO {
  return {
    id: doc._id!.toString(),
    expenseId: doc.expenseId.toString(),
    month: doc.month,
    date: doc.date,
    description: doc.description,
    category: doc.category ?? null,
    vehicle: doc.vehicle ?? null,
    entryType: doc.entryType ?? "expense",
    paidBy: doc.paidBy,
    owedBy: doc.owedBy,
    splitType: doc.splitType,
    isInstallment: doc.isInstallment,
    installmentNumber: doc.installmentNumber,
    installmentTotal: doc.installmentTotal,
    totalAmountCents: doc.totalAmountCents,
    owedAmountCents: doc.owedAmountCents,
    settlementId: doc.settlementId ? doc.settlementId.toString() : null,
    settlementMode: doc.settlementMode ?? null,
    settledAt: doc.settledAt ? doc.settledAt.toISOString() : null,
    createdAt: doc.createdAt.toISOString(),
  };
}

export function serializeSettlement(doc: SettlementDoc): SettlementDTO {
  return {
    id: doc._id!.toString(),
    month: doc.month,
    mode: doc.mode,
    direction: doc.direction,
    susannaOwedCents: doc.susannaOwedCents,
    pietrahOwedCents: doc.pietrahOwedCents,
    netAmountCents: doc.netAmountCents,
    settledBy: doc.settledBy,
    createdAt: doc.createdAt.toISOString(),
  };
}
