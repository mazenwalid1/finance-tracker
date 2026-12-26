import { CircleAlert, X } from "lucide-react";
import { formatMoney } from "../../lib/format";
import type { BudgetStatus } from "./budgetCalculations";

export function BudgetRow({
  budget,
  note,
  onRemove,
}: {
  budget: BudgetStatus;
  /** What to expect for the rest of this month. */
  note?: string;
  onRemove?: () => void;
}) {
  const { category, amount, spent, remaining, percentage } = budget;
  const over = percentage > 100;
  const bar = over ? "bg-danger" : percentage >= 80 ? "bg-warn" : "bg-income";

  return (
    <li>
      <div className="flex items-center justify-between gap-3">
        <bdi className="min-w-0 truncate font-medium">{category}</bdi>
        <span
          className={`flex shrink-0 items-center gap-1.5 ${over ? "font-medium text-danger" : ""}`}
        >
          {over && <CircleAlert size={16} aria-hidden="true" />}
          {over
            ? `Over budget by ${formatMoney(-remaining)}`
            : `${formatMoney(remaining)} left`}
          {onRemove && (
            <button
              type="button"
              onClick={onRemove}
              aria-label={`Remove ${category} budget`}
              className="-mr-3 flex size-11 items-center justify-center rounded-xl text-faint hover:bg-sunk hover:text-ink"
            >
              <X size={18} aria-hidden="true" />
            </button>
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
