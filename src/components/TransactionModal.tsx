import { Trash2, X } from "lucide-react";
import { useLayoutEffect, useRef } from "react";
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
import type { Transaction } from "../types";

const schema = z.object({
  type: z.enum(["income", "expense"]),
  amount: amountSchema,
  category: z.string().trim().min(1, "Pick a category"),
  date: z.iso.date("Pick a date"),
  note: z.string().trim().optional(),
});

type FormValues = z.infer<typeof schema>;

const today = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

/** Adds a transaction, or edits `transaction` when it is given. */
export function TransactionModal({
  transaction,
  onDelete,
  onClose,
}: {
  transaction?: Transaction;
  onDelete: (transaction: Transaction) => void;
  onClose: () => void;
}) {
  const { transactions, add, update } = useTransactions();
  const dialog = useRef<HTMLDialogElement>(null);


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
      date: today(),
      category: "",
      note: "",
    },
  });

  // showModal() keeps focus inside and gives it back when the dialog closes.
  // A layout effect closes it while it is still in the page.
  useLayoutEffect(() => {
    const element = dialog.current;
    element?.showModal();
    setFocus("amount");
    return () => element?.close();
  }, [setFocus]);

  const type = useWatch({ control, name: "type" });
  const category = useWatch({ control, name: "category" });

  const onSubmit = (values: FormValues) => {
    // Reuse the spelling of an existing category: "food" becomes "Food".
    const category = matchCategory(
      getCategories(transactions.filter((item) => item.id !== transaction?.id)),
      values.category,
    );

    if (transaction) update({ ...values, category, id: transaction.id });
    else add({ ...values, category });
    onClose();
  };

  const suggestions = getCategoriesByUse(
    transactions.filter((item) => item.type === type),
  );

  const error = "text-sm text-expense-ink";

  return (
    <dialog
      ref={dialog}
      aria-labelledby="transaction-modal-heading"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="mx-auto mt-auto mb-0 max-h-[94dvh] w-full max-w-lg animate-sheet overflow-y-auto rounded-t-3xl bg-surface text-ink backdrop:bg-black/50 sm:my-auto sm:rounded-3xl"
    >
      <form
        noValidate
        onSubmit={handleSubmit(onSubmit)}
        className="flex flex-col gap-5 p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:p-8"
      >
        <div className="flex items-center justify-between">
          <h2 id="transaction-modal-heading" className="text-xl font-semibold">
            {transaction ? "Edit transaction" : "Add transaction"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="-mr-2 flex size-11 items-center justify-center rounded-xl text-muted hover:bg-sunk"
          >
            <X size={22} aria-hidden="true" />
          </button>
        </div>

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
    </dialog>
  );
}
