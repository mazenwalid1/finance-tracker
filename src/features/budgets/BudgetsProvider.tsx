import { type ReactNode } from "react";
import { useLocalStorage } from "../../hooks/useLocalStorage";
import type { Budget } from "../../types";
import { getMissingBudgets, isBudgetList, setBudget } from "./budgetCalculations";
import { BudgetsContext } from "./budgets-context";

const NO_BUDGETS: Budget[] = [];

export function BudgetsProvider({ children }: { children: ReactNode }) {
  const {
    value: budgets,
    setValue: setBudgets,
    storageError,
    canResetStorage,
    clearUnreadableStorage,
  } = useLocalStorage<Budget[]>("budgets", NO_BUDGETS, isBudgetList);

  return (
    <BudgetsContext.Provider
      value={{
        budgets,
        save: (budget) => setBudgets((prev) => setBudget(prev, budget)),
        remove: (category) =>
          setBudgets((prev) =>
            prev.filter((item) => item.category !== category),
          ),
        restore: (incoming) =>
          setBudgets((prev) => [...prev, ...getMissingBudgets(prev, incoming)]),
        storageError,
        canResetStorage,
        clearUnreadableStorage,
      }}
    >
      {children}
    </BudgetsContext.Provider>
  );
}
