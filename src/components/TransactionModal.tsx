import { useLayoutEffect, useRef } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useTransactions } from "../context/transactions-context";
import { categoryKey, getCategories } from "../lib/categories";
import type { Transaction } from "../types";

const schema = z.object({
  type: z.enum(["income", "expense"]),
  amount: z
    .number({ error: "Enter an amount" })
    .positive("Must be greater than 0")
    .max(1_000_000_000, "This amount is too large")
    .refine(
      (amount) => Math.abs(amount * 100 - Math.round(amount * 100)) < 1e-4,
      "Use at most 2 decimals",
    ),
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
  onClose,
}: {
  transaction?: Transaction;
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

  const onSubmit = (values: FormValues) => {
    // Reuse the spelling of an existing category: "food" becomes "Food".
    const category =
      getCategories(
        transactions.filter((item) => item.id !== transaction?.id),
      ).find((item) => categoryKey(item) === categoryKey(values.category)) ??
      values.category;

    if (transaction) update({ ...values, category, id: transaction.id });
    else add({ ...values, category });
    onClose();
  };

  const suggestions = getCategories(
    transactions.filter((item) => item.type === type),
  );

  const field = "min-h-11 rounded-xl border border-[#CBD1CB] px-3 text-[15px]";
  const label = "flex flex-col gap-1.5 text-[13px] text-[#55615B]";
  const error = "text-xs text-[#9A4A06]";

  return (
    <dialog
      ref={dialog}
      aria-labelledby="transaction-modal-heading"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-white text-[#14201B] backdrop:bg-black/40"
    >
      <form
        noValidate
        onSubmit={handleSubmit(onSubmit)}
        className="flex flex-col gap-4 p-6 sm:p-8"
      >
        <h2 id="transaction-modal-heading" className="text-[22px] font-bold">
          {transaction ? "Edit transaction" : "Add transaction"}
        </h2>

        <div className="flex gap-2">
          {(["expense", "income"] as const).map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={type === t}
              onClick={() => setValue("type", t)}
              className={`min-h-11 flex-1 rounded-xl border text-sm font-medium capitalize ${
                type === t
                  ? "border-2 border-[#0F6E8C] bg-[#E6F1F4]"
                  : "border-[#CBD1CB]"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <label className={label}>
          Amount
          <input
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            placeholder="0.00"
            className={field}
            {...register("amount", { valueAsNumber: true })}
          />
          {errors.amount && (
            <span className={error}>{errors.amount.message}</span>
          )}
        </label>

        <label className={label}>
          Category
          <input
            placeholder="Food"
            list="category-suggestions"
            autoComplete="off"
            className={field}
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

        <label className={label}>
          Date
          <input type="date" className={field} {...register("date")} />
          {errors.date && <span className={error}>{errors.date.message}</span>}
        </label>

        <label className={label}>
          Note (optional)
          <input className={field} {...register("note")} />
        </label>

        <div className="mt-2 flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-12 flex-1 rounded-xl border border-[#CBD1CB] text-sm font-medium"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="min-h-12 flex-[2] rounded-xl bg-[#0F6E8C] text-sm font-semibold text-white"
          >
            {transaction ? "Save changes" : "Save transaction"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
