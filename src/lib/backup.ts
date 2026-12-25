import { isBudgetList } from "../features/budgets/budgetCalculations";
import type { Budget, Transaction } from "../types";
import { isTransactionList } from "./transactions";

const APP = "finance-tracker";
const VERSION = 1;

export type Backup = { transactions: Transaction[]; budgets: Budget[] };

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
  // Backups made before budgets existed do not have this field.
  const budgets = file.budgets ?? [];
  if (!isBudgetList(budgets)) {
    throw new Error("This backup contains damaged budgets.");
  }
  return { transactions: file.transactions, budgets };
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
