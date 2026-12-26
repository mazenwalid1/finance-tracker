import { type ReactNode } from "react";
import { useStoredState } from "../hooks/useStoredState";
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
  } = useStoredState<Transaction[]>(
    "transactions",
    NO_TRANSACTIONS,
    isTransactionList,
  );

  const add: TransactionsContextValue["add"] = (t) =>
    setTransactions((prev) => [{ ...t, id: crypto.randomUUID() }, ...prev]);

  const update: TransactionsContextValue["update"] = (...changed) => {
    const byId = new Map(changed.map((t) => [t.id, t]));
    setTransactions((prev) => prev.map((t) => byId.get(t.id) ?? t));
  };

  const remove: TransactionsContextValue["remove"] = (...ids) =>
    setTransactions((prev) => prev.filter((t) => !ids.includes(t.id)));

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
        update,
        remove,
        clear: () => setTransactions(NO_TRANSACTIONS),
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
