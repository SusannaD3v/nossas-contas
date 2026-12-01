import { MongoClient, type Collection, type Db, type ObjectId } from "mongodb";
import type {
  EntryType,
  SettlementDirection,
  SettlementMode,
  SisterId,
  SplitType,
  VehicleType,
} from "./types";

export interface ExpenseDoc {
  _id?: ObjectId;
  description: string;
  category: string | null;
  vehicle?: VehicleType | null;
  entryType?: EntryType;
  paidBy: SisterId;
  owedBy: SisterId;
  splitType: SplitType;
  isInstallment: boolean;
  installmentCount: number;
  installmentAmountCents: number;
  totalAmountCents: number;
  startMonth: string;
  purchaseDate: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface EntryDoc {
  _id?: ObjectId;
  expenseId: ObjectId;
  month: string;
  date: string;
  description: string;
  category: string | null;
  vehicle?: VehicleType | null;
  entryType?: EntryType;
  paidBy: SisterId;
  owedBy: SisterId;
  splitType: SplitType;
  isInstallment: boolean;
  installmentNumber: number;
  installmentTotal: number;
  totalAmountCents: number;
  owedAmountCents: number;
  settlementId: ObjectId | null;
  settlementMode: SettlementMode | null;
  settledAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface SettlementDoc {
  _id?: ObjectId;
  month: string;
  mode: SettlementMode;
  direction: SettlementDirection;
  susannaOwedCents: number;
  pietrahOwedCents: number;
  netAmountCents: number;
  settledBy: SisterId;
  createdAt: Date;
}

export interface SettingsDoc {
  _id: string;
  settlementDay: number;
  updatedAt: Date;
}

declare global {
  // eslint-disable-next-line no-var
  var _mongoClientPromise: Promise<MongoClient> | undefined;
  // eslint-disable-next-line no-var
  var _mongoIndexesReady: Promise<void> | undefined;
}

function getMongoClientPromise(): Promise<MongoClient> {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("Variável de ambiente MONGODB_URI não configurada.");
  }

  if (!global._mongoClientPromise) {
    const client = new MongoClient(uri, {
      maxPoolSize: 10,
    });
    global._mongoClientPromise = client.connect();
  }

  return global._mongoClientPromise;
}

export async function getDb(): Promise<Db> {
  const client = await getMongoClientPromise();
  const dbName = process.env.MONGODB_DB || "gastos_irmas";
  return client.db(dbName);
}

export interface AppCollections {
  expenses: Collection<ExpenseDoc>;
  entries: Collection<EntryDoc>;
  settlements: Collection<SettlementDoc>;
  settings: Collection<SettingsDoc>;
}

async function ensureIndexes(collections: AppCollections): Promise<void> {
  if (!global._mongoIndexesReady) {
    global._mongoIndexesReady = Promise.all([
      collections.entries.createIndex({ month: 1, createdAt: -1 }),
      collections.entries.createIndex({ expenseId: 1 }),
      collections.entries.createIndex({ settlementId: 1 }),
      collections.settlements.createIndex({ month: 1, createdAt: -1 }),
    ])
      .then(() => undefined)
      .catch((err) => {
        global._mongoIndexesReady = undefined;
        throw err;
      });
  }
  await global._mongoIndexesReady;
}

export async function getCollections(): Promise<AppCollections> {
  const db = await getDb();
  const collections: AppCollections = {
    expenses: db.collection<ExpenseDoc>("expenses"),
    entries: db.collection<EntryDoc>("entries"),
    settlements: db.collection<SettlementDoc>("settlements"),
    settings: db.collection<SettingsDoc>("settings"),
  };
  await ensureIndexes(collections);
  return collections;
}
