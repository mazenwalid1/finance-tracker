import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { StorageAlert } from "../../components/StorageAlert";
import { useTransactions } from "../../context/transactions-context";
import { amountSchema } from "../../lib/amount";
import { getCategories, matchCategory } from "../../lib/categories";
import { formatMoney, formatMonth } from "../../lib/format";
import { getBudgetStatuses, type BudgetStatus } from "./budgetCalculations";
import { useBudgets } from "./budgets-context";

const schema = z.object({
  category: z.string().trim().min(1, "Pick a category"),
  amount: amountSchema,
});

type FormValues = z.infer<typeof schema>;

const getTone = (percentage: number) => {
  if (percentage > 100) return { bar: "bg-[#B42318]", text: "text-[#B42318]" };
  if (percentage >= 80) return { bar: "bg-[#D97745]", text: "text-[#9A4A06]" };
  return { bar: "bg-[#2F7F68]", text: "text-[#55615B]" };
};

function BudgetRow({
  budget,
  onRemove,
}: {
  budget: BudgetStatus;
  onRemove: () => void;
}) {
  const { category, amount, spent, remaining, percentage } = budget;
  const tone = getTone(percentage);

  return (
    <li>
      <div className="flex flex-wrap items-center justify-between gap-x-3 text-sm">
        <span className="font-semibold">{category}</span>
        <span className="flex items-center text-[#55615B]">
          {formatMoney(spent)} of {formatMoney(amount)}
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Remove ${category} budget`}
            className="ml-1 min-h-10 px-2 hover:text-[#9A4A06]"
          >
            ✕
          </button>
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={`${category} budget used`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.min(Math.round(percentage), 100)}
        aria-valuetext={`${Math.round(percentage)}% used`}
        className="h-2 overflow-hidden rounded-full bg-[#EEF0EC]"
      >
        <div
          className={`h-full rounded-full ${tone.bar}`}
          style={{ width: `${Math.min(percentage, 100)}%` }}
        />
      </div>
      <p className={`mt-1 text-xs ${tone.text}`}>
        {remaining < 0
          ? `Over budget by ${formatMoney(-remaining)}`
          : `${formatMoney(remaining)} left`}
      </p>
    </li>
  );
}

export function Budgets({ month }: { month: string }) {
  const { transactions } = useTransactions();
  const {
    budgets,
    save,
    remove,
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

  const statuses = getBudgetStatuses(budgets, transactions, month);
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

  const field =
    "min-h-10 w-full rounded-lg border border-[#CBD1CB] bg-white px-3 text-sm font-normal";
  const label = "flex flex-1 basis-40 flex-col gap-1 text-xs font-medium text-[#55615B]";
  const error = "text-xs text-[#9A4A06]";

  return (
    <section
      aria-labelledby="budgets-heading"
      className="rounded-2xl border border-[#E3E6E1] bg-white p-5"
    >
      <h2 id="budgets-heading" className="text-base font-semibold">
        Monthly budgets
      </h2>
      <p className="mt-1 text-xs text-[#7A857F]">{formatMonth(month)}</p>

      {storageError && (
        <div className="mt-4">
          <StorageAlert
            message={storageError}
            onReset={canResetStorage ? clearUnreadableStorage : undefined}
          />
        </div>
      )}

      {statuses.length === 0 ? (
        <p className="mt-4 text-sm text-[#55615B]">
          Set a monthly limit for a category to see how much is left.
        </p>
      ) : (
        <ul className="mt-4 grid gap-x-8 gap-y-4 md:grid-cols-2">
          {statuses.map((budget) => (
            <BudgetRow
              key={budget.category}
              budget={budget}
              onRemove={() => remove(budget.category)}
            />
          ))}
        </ul>
      )}

      <form
        noValidate
        onSubmit={handleSubmit(onSubmit)}
        className="mt-5 flex max-w-2xl flex-wrap items-start gap-3 border-t border-[#EEF0EC] pt-4"
      >
        <label className={label}>
          Budget category
          <input
            list="budget-category-suggestions"
            autoComplete="off"
            className={field}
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
        <label className={label}>
          Monthly limit
          <input
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0"
            className={field}
            {...register("amount", { valueAsNumber: true })}
          />
          {errors.amount && (
            <span className={error}>{errors.amount.message}</span>
          )}
        </label>
        <button
          type="submit"
          className="mt-5 min-h-10 rounded-lg bg-[#0F6E8C] px-4 text-sm font-semibold text-white hover:bg-[#094D63]"
        >
          Save budget
        </button>
      </form>
    </section>
  );
}
