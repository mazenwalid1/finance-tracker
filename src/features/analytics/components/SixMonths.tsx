import { useState } from "react";
import {
  formatAxisAmount,
  formatMoney,
  formatMonth,
  formatShortMonth,
} from "../../../lib/format";
import type { MonthlySeriesPoint } from "../types/analytics.types";

/** Income and spending side by side. Picking a month opens it. */
export function SixMonths({
  data,
  month,
  onSelect,
}: {
  data: MonthlySeriesPoint[];
  month: string;
  onSelect: (month: string) => void;
}) {
  const [active, setActive] = useState<string | null>(null);
  const max = Math.max(...data.flatMap((point) => [point.income, point.expenses]));

  if (max === 0) {
    return <p className="text-muted">Nothing added in these six months.</p>;
  }

  const shown =
    data.find((point) => point.month === (active ?? month)) ?? data[5];
  const height = (value: number) => ({ height: `${(value / max) * 100}%` });

  return (
    <div>
      <p className="mb-3 text-sm text-muted">{formatMonth(shown.month)}</p>
      <dl className="mb-5 flex flex-wrap gap-x-6 gap-y-1">
        {(
          [
            ["Came in", shown.income, "bg-income"],
            ["Spent", shown.expenses, "bg-expense"],
          ] as const
        ).map(([label, value, color]) => (
          <div key={label} className="flex items-center gap-2">
            <span aria-hidden="true" className={`size-3 rounded-sm ${color}`} />
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="font-medium">{formatMoney(value)}</dd>
          </div>
        ))}
      </dl>

      <div className="relative">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 border-t border-line text-right text-xs text-faint"
        >
          {formatAxisAmount(max)}
        </div>
        <div className="grid grid-cols-6" onMouseLeave={() => setActive(null)}>
          {data.map((point) => (
            <button
              key={point.month}
              type="button"
              aria-pressed={point.month === month}
              aria-label={`${formatMonth(point.month)}: came in ${formatMoney(point.income)}, spent ${formatMoney(point.expenses)}`}
              onClick={() => onSelect(point.month)}
              onMouseEnter={() => setActive(point.month)}
              onFocus={() => setActive(point.month)}
              onBlur={() => setActive(null)}
              className="group rounded-xl pt-5"
            >
              <span className="flex h-40 items-end justify-center gap-0.5 border-b border-line-strong">
                <span
                  className="w-3 rounded-t bg-income sm:w-4"
                  style={height(point.income)}
                />
                <span
                  className="w-3 rounded-t bg-expense sm:w-4"
                  style={height(point.expenses)}
                />
              </span>
              <span className="mx-auto mt-2 block w-fit rounded-lg px-2 py-1 text-sm text-muted group-hover:bg-sunk group-aria-pressed:bg-brand-soft group-aria-pressed:font-medium group-aria-pressed:text-ink">
                {formatShortMonth(point.month)}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
