import { Trash2 } from "lucide-react";
import { useLayoutEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useTransactions } from "../context/transactions-context";
import { amountSchema } from "../lib/amount";
import {
  categoryKey,
  getCategories,
  getCategoriesByUse,
  matchCategory,
} from "../lib/categories";
import { toLocalIsoDate } from "../lib/dates";
import { getBanks } from "../features/banks/banks";
import type { Transaction } from "../types";
import { Sheet } from "./Sheet";

const schema = z.object({
  type: z.enum(["income", "expense"]),
  amount: amountSchema,
  category: z.string().trim().min(1, "Pick a category"),
  date: z.iso.date("Pick a date"),
  note: z.string().trim().optional(),
  bank: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

/** Adds a transaction, or edits `transaction` when it is given. */
export function TransactionModal({
  transaction,
  onEdited,
  onDelete,
  onClose,
}: {
  transaction?: Transaction;
  onEdited: (before: Transaction, after: Transaction) => void;
  onDelete: (transaction: Transaction) => void;
  onClose: () => void;
}) {
  const { transactions, add, update } = useTransactions();

  const {
    register,
    handleSubmit,
    control,
    setValue,
    setFocus,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: transaction ?? {
      type: "expense",
      date: toLocalIsoDate(new Date()),
      category: "",
      note: "",
    },
  });

  useLayoutEffect(() => setFocus("amount"), [setFocus]);

  const type = useWatch({ control, name: "type" });
  const category = useWatch({ control, name: "category" });

  const onSubmit = (values: FormValues) => {
    // Reuse the spelling of an existing category: "food" becomes "Food".
    const category = matchCategory(
      getCategories(transactions.filter((item) => item.id !== transaction?.id)),
      values.category,
    );

    const bank = values.bank || undefined;
    if (transaction) {
      const edited = { ...transaction, ...values, category, bank };
      update(edited);
      onEdited(transaction, edited);
    } else {
      add({ ...values, category, bank });
    }
    onClose();
  };

  const banks = getBanks(transactions);
  const suggestions = getCategoriesByUse(
    transactions.filter((item) => item.type === type),
  );

  const error = "text-sm text-expense-ink";

  return (
    <Sheet
      title={transaction ? "Edit transaction" : "Add transaction"}
      onClose={onClose}
    >
      <form
        noValidate
        onSubmit={handleSubmit(onSubmit)}
        className="flex flex-col gap-5"
      >
        <div className="flex rounded-xl bg-sunk p-1">
          {(["expense", "income"] as const).map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={type === t}
              onClick={() => setValue("type", t)}
              className="min-h-11 flex-1 rounded-lg text-muted aria-pressed:bg-surface aria-pressed:font-medium aria-pressed:text-ink aria-pressed:shadow-sm"
            >
              {t === "expense" ? "Spent" : "Came in"}
            </button>
          ))}
        </div>

        <label className="field-label">
          Amount
          <input
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            placeholder="0.00"
            className="field h-16 text-3xl! font-semibold"
            {...register("amount", { valueAsNumber: true })}
          />
          {errors.amount && (
            <span className={error}>{errors.amount.message}</span>
          )}
        </label>

        <label className="field-label">
          Category
          <input
            placeholder="Food"
            list="category-suggestions"
            autoComplete="off"
            className="field"
            {...register("category")}
          />
          <datalist id="category-suggestions">
            {suggestions.map((item) => (
              <option key={item} value={item} />
            ))}
          </datalist>
          {errors.category && (
            <span className={error}>{errors.category.message}</span>
          )}
        </label>
        {suggestions.length > 0 && (
          <div
            role="group"
            aria-label="Your categories"
            className="-mt-2 flex flex-wrap gap-2"
          >
            {suggestions.slice(0, 6).map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={categoryKey(category) === categoryKey(item)}
                onClick={() =>
                  setValue("category", item, { shouldValidate: true })
                }
                className="min-h-10 rounded-full bg-sunk px-4 text-sm aria-pressed:bg-brand-fill aria-pressed:text-white"
              >
                {item}
              </button>
            ))}
          </div>
        )}

        <label className="field-label">
          Date
          <input type="date" className="field" {...register("date")} />
          {errors.date && <span className={error}>{errors.date.message}</span>}
        </label>

        <label className="field-label">
          Note (optional)
          <input className="field" {...register("note")} />
        </label>

        {banks.length > 0 && (
          <label className="field-label">
            Bank (optional)
            <select className="field" {...register("bank")}>
              <option value="">No bank</option>
              {banks.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
        )}

        <div className="mt-1 flex gap-3">
          {transaction && (
            <button
              type="button"
              onClick={() => onDelete(transaction)}
              className="btn btn-quiet min-h-12 text-danger!"
            >
              <Trash2 size={18} aria-hidden="true" />
              Delete
            </button>
          )}
          <button type="submit" className="btn btn-primary min-h-12 flex-1">
            {transaction ? "Save changes" : "Save transaction"}
          </button>
        </div>
      </form>
    </Sheet>
  );
}
