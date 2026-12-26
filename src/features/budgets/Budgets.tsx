import { Plus } from "lucide-react";
import { StorageAlert } from "../../components/StorageAlert";
import { useTransactions } from "../../context/transactions-context";
import { formatMonth } from "../../lib/format";
import {
  getMonthKey,
  getMonthOptions,
} from "../analytics/utils/financeCalculations";
import { BudgetRow } from "./BudgetRow";
import { getBudgetStatuses } from "./budgetCalculations";
import { toLocalIsoDate } from "../../lib/dates";
import type { Budget } from "../../types";
import { getBudgetWarnings, getPace } from "../forecast/forecast";
import { usePeople } from "../people/people-context";
import { useBudgets } from "./budgets-context";

export function Budgets({
  month,
  onMonthChange,
  onAdd,
  onEdit,
}: {
  month: string;
  onMonthChange: (month: string) => void;
  onAdd: () => void;
  onEdit: (budget: Budget) => void;
}) {
  const { transactions } = useTransactions();
  const { isCounted } = usePeople();
  const {
    budgets,
    storageError,
    canResetStorage,
    clearUnreadableStorage,
  } = useBudgets();
  const counted = transactions.filter(isCounted);
  const statuses = getBudgetStatuses(budgets, counted, month);
  const today = toLocalIsoDate(new Date());
  const warnings = today.startsWith(month)
    ? getBudgetWarnings(statuses, today, getPace(counted, today))
    : undefined;
  return (
    <div className="px-5 py-6 sm:px-8 lg:px-0 lg:py-4">
      <div className="mb-6 flex items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold">Budgets</h1>
        <select
          aria-label="Month"
          value={month}
          onChange={(event) => onMonthChange(event.target.value)}
          className="field w-auto!"
        >
          {getMonthOptions(transactions, getMonthKey(new Date())).map(
            (item) => (
              <option key={item} value={item}>
                {formatMonth(item)}
              </option>
            ),
          )}
        </select>
      </div>

      {storageError && (
        <div className="mb-6">
          <StorageAlert
            message={storageError}
            onReset={canResetStorage ? clearUnreadableStorage : undefined}
          />
        </div>
      )}

      {statuses.length === 0 ? (
        <p className="max-w-prose text-muted">
          Pick a category you want to keep an eye on and set a limit. The same
          limit applies every month.
        </p>
      ) : (
        <ul className="grid grid-cols-1 gap-x-14 gap-y-7 lg:grid-cols-2">
          {statuses.map((budget) => (
            <BudgetRow
              key={budget.category}
              budget={budget}
              note={warnings?.get(budget.category)}
              onEdit={() =>
                onEdit({ category: budget.category, amount: budget.amount })
              }
            />
          ))}
        </ul>
      )}

      <button
        type="button"
        onClick={onAdd}
        className="btn btn-primary mt-8"
      >
        <Plus size={18} aria-hidden="true" />
        Add budget
      </button>
    </div>
  );
}
