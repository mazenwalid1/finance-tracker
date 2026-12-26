import { CircleAlert, Pencil } from "lucide-react";
import { formatMoney } from "../../lib/format";
import type { BudgetStatus } from "./budgetCalculations";

export function BudgetRow({
  budget,
  note,
  onEdit,
}: {
  budget: BudgetStatus;
  /** What to expect for the rest of this month. */
  note?: string;
  onEdit?: () => void;
}) {
  const { category, amount, spent, remaining, percentage } = budget;
  const over = percentage > 100;
  const bar = over ? "bg-danger" : percentage >= 80 ? "bg-warn" : "bg-income";

  return (
    <li className="relative">
      <div className="flex items-center justify-between gap-3">
        {onEdit ? (
          // Its ::after covers the row, so all of it can be tapped.
          <button
            type="button"
            onClick={onEdit}
            aria-label={`Change ${category} budget`}
            className="min-w-0 text-left font-medium break-words after:absolute after:-inset-x-2 after:-inset-y-3 after:rounded-xl"
          >
            <bdi>{category}</bdi>
          </button>
        ) : (
          <bdi className="min-w-0 font-medium break-words">{category}</bdi>
        )}
        <span
          className={`flex shrink-0 items-center gap-1.5 ${over ? "font-medium text-danger" : ""}`}
        >
          {over && <CircleAlert size={16} aria-hidden="true" />}
          {over
            ? `${formatMoney(-remaining)} over`
            : `${formatMoney(remaining)} left`}
          {onEdit && (
            <Pencil size={16} aria-hidden="true" className="ml-1 text-faint" />
          )}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={`${category} budget used`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.min(Math.round(percentage), 100)}
        aria-valuetext={`${Math.round(percentage)}% used`}
        className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-sunk"
      >
        <div
          className={`h-full rounded-full ${bar}`}
          style={{ width: `${Math.min(percentage, 100)}%` }}
        />
      </div>
      <p className="mt-1.5 text-sm text-faint">
        {formatMoney(spent)} of {formatMoney(amount)}
      </p>
      {note && <p className="mt-0.5 text-sm text-muted">{note}</p>}
    </li>
  );
}
