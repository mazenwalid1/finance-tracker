import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { StorageAlert } from "../../components/StorageAlert";
import { useTransactions } from "../../context/transactions-context";
import { amountSchema } from "../../lib/amount";
import { getCategories, matchCategory } from "../../lib/categories";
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

const schema = z.object({
  category: z.string().trim().min(1, "Pick a category"),
  amount: amountSchema,
});

type FormValues = z.infer<typeof schema>;

export function Budgets({
  month,
  onMonthChange,
  onRemove,
}: {
  month: string;
  onMonthChange: (month: string) => void;
  onRemove: (budget: Budget) => void;
}) {
  const { transactions } = useTransactions();
  const { isCounted } = usePeople();
  const {
    budgets,
    save,
    storageError,
    canResetStorage,
    clearUnreadableStorage,
  } = useBudgets();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { category: "" },
  });

  const counted = transactions.filter(isCounted);
  const statuses = getBudgetStatuses(budgets, counted, month);
  const today = toLocalIsoDate(new Date());
  const warnings = today.startsWith(month)
    ? getBudgetWarnings(statuses, today, getPace(counted, today))
    : undefined;
  const suggestions = getCategories(
    transactions.filter((transaction) => transaction.type === "expense"),
  );

  const onSubmit = (values: FormValues) => {
    save({
      ...values,
      category: matchCategory(suggestions, values.category),
    });
    reset();
  };

  const error = "text-sm text-expense-ink";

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
              onRemove={() =>
                onRemove({ category: budget.category, amount: budget.amount })
              }
            />
          ))}
        </ul>
      )}

      <form
        noValidate
        onSubmit={handleSubmit(onSubmit)}
        className="mt-10 grid max-w-2xl grid-cols-1 items-start gap-4 rounded-2xl bg-sunk p-5 sm:grid-cols-[1fr_1fr_auto]"
      >
        <label className="field-label">
          Budget category
          <input
            list="budget-category-suggestions"
            autoComplete="off"
            className="field"
            {...register("category")}
          />
          <datalist id="budget-category-suggestions">
            {suggestions.map((item) => (
              <option key={item} value={item} />
            ))}
          </datalist>
          {errors.category && (
            <span className={error}>{errors.category.message}</span>
          )}
        </label>
        <label className="field-label">
          Monthly limit
          <input
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0"
            className="field"
            {...register("amount", { valueAsNumber: true })}
          />
          {errors.amount && (
            <span className={error}>{errors.amount.message}</span>
          )}
        </label>
        <button
          type="submit"
          className="btn btn-primary sm:mt-[1.6875rem]"
        >
          Save budget
        </button>
      </form>
    </div>
  );
}
