import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Sheet } from "../../components/Sheet";
import { useTransactions } from "../../context/transactions-context";
import { amountSchema } from "../../lib/amount";
import { getCategories, matchCategory } from "../../lib/categories";
import type { Budget } from "../../types";
import { useBudgets } from "./budgets-context";

const schema = z.object({
  category: z.string().trim().min(1, "Pick a category"),
  amount: amountSchema,
});

type FormValues = z.infer<typeof schema>;

const error = "text-sm text-expense-ink";

/** Adds a budget, or changes the limit of an existing one. */
export function BudgetSheet({
  budget,
  onRemove,
  onClose,
}: {
  budget?: Budget;
  onRemove: (budget: Budget) => void;
  onClose: () => void;
}) {
  const { transactions } = useTransactions();
  const { save } = useBudgets();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: budget ?? { category: "" },
  });
  const suggestions = getCategories(
    transactions.filter((transaction) => transaction.type === "expense"),
  );

  const onSubmit = (values: FormValues) => {
    save({
      ...values,
      category: budget?.category ?? matchCategory(suggestions, values.category),
    });
    onClose();
  };

  return (
    <Sheet
      title={budget ? `${budget.category} budget` : "Add budget"}
      onClose={onClose}
    >
      <form
        noValidate
        onSubmit={handleSubmit(onSubmit)}
        className="flex flex-col gap-5"
      >
        {!budget && (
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
        )}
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
        <div className="flex flex-wrap gap-3">
          <button type="submit" className="btn btn-primary flex-1">
            Save budget
          </button>
          {budget && (
            <button
              type="button"
              onClick={() => onRemove(budget)}
              className="btn btn-quiet"
            >
              Remove
            </button>
          )}
        </div>
      </form>
    </Sheet>
  );
}
