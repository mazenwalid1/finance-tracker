import { usePeople } from "../features/people/people-context";
import { formatDate, formatMoney } from "../lib/format";
import type { Transaction } from "../types";
import { CategoryIcon } from "./CategoryIcon";

export function TransactionRow({
  transaction,
  showDate = false,
  showBank = false,
  onEdit,
}: {
  transaction: Transaction;
  showDate?: boolean;
  showBank?: boolean;
  onEdit: (transaction: Transaction) => void;
}) {
  const { isCounted } = usePeople();
  const { type, amount, category, date } = transaction;
  const note = transaction.note?.trim();
  const income = type === "income";
  const detail = [
    note ? category : "",
    showDate ? formatDate(date) : "",
    showBank ? transaction.bank : "",
    isCounted(transaction) ? "" : "Not counted",
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <li>
      <button
        type="button"
        onClick={() => onEdit(transaction)}
        className="-mx-2 flex min-h-16 w-[calc(100%+1rem)] items-center gap-3 rounded-xl px-2 text-left hover:bg-sunk"
      >
        <span className="sr-only">Edit</span>
        <CategoryIcon category={category} />
        <span className="min-w-0 flex-1">
          <bdi className="block truncate font-medium">{note || category}</bdi>
          {detail && (
            <span className="block truncate text-sm text-faint">{detail}</span>
          )}
        </span>
        <span
          className={`shrink-0 font-medium ${income ? "text-income-ink" : ""}`}
        >
          {income ? "+" : "\u2212"}
          {formatMoney(amount)}
        </span>
      </button>
    </li>
  );
}
