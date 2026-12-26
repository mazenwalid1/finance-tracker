import { isBudgetList } from "../features/budgets/budgetCalculations";
import { isPersonList } from "../features/people/people";
import type { Budget, Person, Transaction } from "../types";
import { DAY_MS } from "./dates";
import { isStartDay } from "./months";
import { isTransactionList } from "./transactions";

const APP = "finance-tracker";
const VERSION = 1;

export type Backup = {
  transactions: Transaction[];
  budgets: Budget[];
  people: Person[];
  /** The day months start on. */
  monthStart?: number;
};

export const createBackup = (backup: Backup, now = new Date()) =>
  JSON.stringify(
    { app: APP, version: VERSION, exportedAt: now.toISOString(), ...backup },
    null,
    2,
  );

const isIsoDate = (value: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return (
    !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
};

/** Throws an Error with a user-readable message when the file is not usable. */
export function parseBackup(text: string): Backup {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("This file is not a Finance Tracker backup.");
  }

  const file = data as Record<string, unknown> | null;
  if (typeof file !== "object" || file === null || file.app !== APP) {
    throw new Error("This file is not a Finance Tracker backup.");
  }
  if (file.version !== VERSION) {
    throw new Error("This backup was made by a different version of the app.");
  }
  if (
    !isTransactionList(file.transactions) ||
    !file.transactions.every((transaction) => isIsoDate(transaction.date))
  ) {
    throw new Error("This backup contains damaged transactions.");
  }
  // Backups made before budgets or people existed do not have these fields.
  const budgets = file.budgets ?? [];
  if (!isBudgetList(budgets)) {
    throw new Error("This backup contains damaged budgets.");
  }
  const people = file.people ?? [];
  if (!isPersonList(people)) {
    throw new Error("This backup contains damaged people.");
  }
  const { monthStart } = file;
  if (monthStart !== undefined && !isStartDay(monthStart)) {
    throw new Error("This backup contains damaged settings.");
  }
  return {
    transactions: file.transactions,
    budgets,
    people,
    ...(monthStart !== undefined && { monthStart }),
  };
}

/** Incoming transactions that are not already saved. */
export const getMissingTransactions = (
  existing: Transaction[],
  incoming: Transaction[],
) => {
  const seen = new Set(existing.map((transaction) => transaction.id));
  return incoming.filter(({ id }) => {
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
};

export type BackupStatus = { savedAt: number | null; snoozedUntil: number };

export const NEVER_BACKED_UP: BackupStatus = { savedAt: null, snoozedUntil: 0 };
export const SNOOZE_DAYS = 7;
const REMIND_AFTER_DAYS = 30;
/** Fewer than this are quick to type again. */
const MIN_TRANSACTIONS = 10;

export const isBackupStatus = (value: unknown): value is BackupStatus => {
  const status = value as BackupStatus | null;
  return (
    typeof status === "object" &&
    status !== null &&
    (status.savedAt === null || typeof status.savedAt === "number") &&
    typeof status.snoozedUntil === "number"
  );
};

export const isBackupDue = (
  { savedAt, snoozedUntil }: BackupStatus,
  transactionCount: number,
  now: number,
) =>
  transactionCount >= MIN_TRANSACTIONS &&
  now >= snoozedUntil &&
  (savedAt === null || now - savedAt > REMIND_AFTER_DAYS * DAY_MS);
