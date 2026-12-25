import { CategoryIcon } from "../../../components/CategoryIcon";
import { formatMoney } from "../../../lib/format";
import type { CategorySpending } from "../types/analytics.types";

/** Ranked spending. Bars are relative to the largest category. */
export function CategoryBars({
  data,
  onSelect,
}: {
  data: CategorySpending[];
  onSelect: (category: string) => void;
}) {
  if (data.length === 0) {
    return <p className="text-muted">No spending in this month.</p>;
  }

  return (
    <ul>
      {data.map(({ category, amount, percentage }) => (
        <li key={category}>
          <button
            type="button"
            onClick={() => onSelect(category)}
            className="-mx-2 flex min-h-16 w-[calc(100%+1rem)] items-center gap-3 rounded-xl px-2 py-2 text-left hover:bg-sunk"
          >
            <CategoryIcon category={category} />
            <span className="min-w-0 flex-1">
              <span className="flex justify-between gap-3">
                <bdi className="truncate font-medium">{category}</bdi>
                <span className="shrink-0">
                  {formatMoney(amount)}
                  <span className="ml-2 inline-block w-10 text-right text-sm text-faint">
                    {Math.round(percentage)}%
                  </span>
                </span>
              </span>
              <span className="mt-1.5 block h-2">
                <span
                  className="block h-full min-w-1 rounded-r bg-expense"
                  style={{ width: `${(amount / data[0].amount) * 100}%` }}
                />
              </span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
