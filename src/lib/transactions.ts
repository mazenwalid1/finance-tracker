import type { Transaction } from "../types";

export const isTransaction = (item: unknown): item is Transaction => {
  if (typeof item !== "object" || item === null) return false;
  const transaction = item as Record<string, unknown>;

  return (
    typeof transaction.id === "string" &&
    (transaction.type === "income" || transaction.type === "expense") &&
    typeof transaction.amount === "number" &&
    Number.isFinite(transaction.amount) &&
    transaction.amount > 0 &&
    typeof transaction.category === "string" &&
    typeof transaction.date === "string" &&
    (transaction.note === undefined || typeof transaction.note === "string") &&
    (transaction.party === undefined ||
      typeof transaction.party === "string") &&
    (transaction.bank === undefined || typeof transaction.bank === "string")
  );
};

export const isTransactionList = (value: unknown): value is Transaction[] =>
  Array.isArray(value) && value.every(isTransaction);
