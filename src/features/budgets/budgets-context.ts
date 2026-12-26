import { createContext, useContext } from "react";
import type { Budget } from "../../types";

export type BudgetsContextValue = {
  budgets: Budget[];
  /** Adds a budget, or replaces the one for the same category. */
  save: (budget: Budget) => void;
  remove: (category: string) => void;
  clear: () => void;
  /** Adds budgets for categories that have none yet. */
  restore: (budgets: Budget[]) => void;
  storageError: string | null;
  canResetStorage: boolean;
  clearUnreadableStorage: () => void;
};

export const BudgetsContext = createContext<BudgetsContextValue | null>(null);

export function useBudgets() {
  const context = useContext(BudgetsContext);
  if (!context) {
    throw new Error("useBudgets must be used inside BudgetsProvider");
  }
  return context;
}
