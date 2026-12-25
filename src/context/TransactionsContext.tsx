import { type ReactNode } from "react";
import { useLocalStorage } from "../hooks/useLocalStorage";
import { getMissingTransactions } from "../lib/backup";
import { isTransactionList } from "../lib/transactions";
import type { Transaction } from "../types";
import {
  TransactionsContext,
  type TransactionsContextValue,
} from "./transactions-context";

const NO_TRANSACTIONS: Transaction[] = [];

export function TransactionsProvider({ children }: { children: ReactNode }) {
  const {
    value: transactions,
    setValue: setTransactions,
    storageError,
    canResetStorage,
    clearUnreadableStorage,
  } = useLocalStorage<Transaction[]>(
    "transactions",
    NO_TRANSACTIONS,
    isTransactionList,
  );

  const add: TransactionsContextValue["add"] = (t) =>
    setTransactions((prev) => [{ ...t, id: crypto.randomUUID() }, ...prev]);

  const remove: TransactionsContextValue["remove"] = (id) =>
    setTransactions((prev) => prev.filter((t) => t.id !== id));

  const restore: TransactionsContextValue["restore"] = (incoming) =>
    setTransactions((prev) => [
      ...getMissingTransactions(prev, incoming),
      ...prev,
    ]);

  return (
    <TransactionsContext.Provider
      value={{
        transactions,
        add,
        remove,
        restore,
        storageError,
        canResetStorage,
        clearUnreadableStorage,
      }}
    >
      {children}
    </TransactionsContext.Provider>
  );
}
