export type SisterId = "susanna" | "pietrah";

export type SplitType = "split_50_50" | "full_other" | "full_payer";

export type SettlementMode = "separate" | "offset";

export type SettlementDirection =
  | "susanna_to_pietrah"
  | "pietrah_to_susanna"
  | "even";

export const SISTERS: Record<SisterId, { id: SisterId; name: string; initial: string }> = {
  susanna: { id: "susanna", name: "Susanna", initial: "S" },
  pietrah: { id: "pietrah", name: "Pietrah", initial: "P" },
};

export function getOtherSister(sister: SisterId): SisterId {
  return sister === "susanna" ? "pietrah" : "susanna";
}

export const CATEGORIES = [
  "Carro",
  "Moto",
  "Combustível",
  "Lazer",
  "Bebida",
  "Compra conjunta",
  "Família",
] as const;

export type CategoryName = (typeof CATEGORIES)[number];

export type VehicleType = "carro" | "moto";

export type EntryType = "expense" | "payment";

export interface EntryDTO {
  id: string;
  expenseId: string;
  month: string;
  date: string;
  description: string;
  category: string | null;
  vehicle: VehicleType | null;
  entryType: EntryType;
  paidBy: SisterId;
  owedBy: SisterId;
  splitType: SplitType;
  isInstallment: boolean;
  installmentNumber: number;
  installmentTotal: number;
  totalAmountCents: number;
  owedAmountCents: number;
  settlementId: string | null;
  settlementMode: SettlementMode | null;
  settledAt: string | null;
  createdAt: string;
}

export interface SettlementDTO {
  id: string;
  month: string;
  mode: SettlementMode;
  direction: SettlementDirection;
  susannaOwedCents: number;
  pietrahOwedCents: number;
  netAmountCents: number;
  settledBy: SisterId;
  createdAt: string;
}

export interface CategoryBreakdownItem {
  category: string;
  totalAmountCents: number;
  count: number;
}

export interface PersonSpendingSummary {
  susannaPaidCents: number;
  pietrahPaidCents: number;
  susannaCount: number;
  pietrahCount: number;
  totalMonthCents: number;
}

export interface LastFuelItem {
  paidBy: SisterId;
  date: string;
  amountCents: number;
}

export interface FuelSummary {
  carroCents: number;
  motoCents: number;
  carroSusannaCents: number;
  carroPietrahCents: number;
  motoSusannaCents: number;
  motoPietrahCents: number;
  carroCount: number;
  motoCount: number;
  totalCents: number;
  lastCarro: LastFuelItem | null;
  lastMoto: LastFuelItem | null;
}

export interface DashboardSummaryDTO {
  month: string;
  settlementDay: number;
  unsettled: {
    susannaOwesPietrahCents: number;
    pietrahOwesSusannaCents: number;
    susannaOwesCount: number;
    pietrahOwesCount: number;
  };
  settled: {
    susannaOwesPietrahCents: number;
    pietrahOwesSusannaCents: number;
  };
  byCategory: CategoryBreakdownItem[];
  byPerson: PersonSpendingSummary;
  fuel: FuelSummary;
  totalEntriesCount: number;
  settlements: SettlementDTO[];
  recentEntries: EntryDTO[];
}
