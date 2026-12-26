import { Plus } from "lucide-react";
import { MonthSelect } from "../../components/MonthSelect";
import { StorageAlert } from "../../components/StorageAlert";
import { useTransactions } from "../../context/transactions-context";
import { BudgetRow } from "./BudgetRow";
import { getBudgetStatuses } from "./budgetCalculations";
import { toLocalIsoDate } from "../../lib/dates";
import type { Budget } from "../../types";
import { getBudgetWarnings, getPace } from "../forecast/forecast";
import { useMonthStart } from "../month-start/month-start-context";
import { MonthDates } from "../month-start/MonthDates";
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
  const { startDay, currentMonth } = useMonthStart();
  const {
    budgets,
    storageError,
    canResetStorage,
    clearUnreadableStorage,
  } = useBudgets();
  const counted = transactions.filter(isCounted);
  const statuses = getBudgetStatuses(budgets, counted, month, startDay);
  const today = toLocalIsoDate(new Date());
  const warnings = month === currentMonth
    ? getBudgetWarnings(statuses, today, getPace(counted, today, startDay))
    : undefined;
  return (
    <div className="px-5 py-6 sm:px-8 lg:px-0 lg:py-4">
      <div className="mb-6">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-3xl font-semibold">Budgets</h1>
          <MonthSelect month={month} onChange={onMonthChange} />
        </div>
        <MonthDates month={month} className="mt-1 text-right text-muted" />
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
