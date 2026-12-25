import { useTransactions } from "../../context/transactions-context";
import { formatDate, formatMoney } from "../../lib/format";

export function RecentTransactions({
  onViewAll,
}: {
  onViewAll: () => void;
}) {
  const { transactions } = useTransactions();
  const recent = [...transactions]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 5);

  return (
    <section
      aria-labelledby="recent-transactions-heading"
      className="rounded-2xl border border-line bg-surface p-5"
    >
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 id="recent-transactions-heading" className="text-base font-semibold">
          Recent transactions
        </h2>
        {transactions.length > 0 && (
          <button
            type="button"
            onClick={onViewAll}
            className="text-sm font-semibold text-brand hover:text-brand-hover"
          >
            View all
          </button>
        )}
      </div>

      {recent.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line-strong px-4 py-8 text-center">
          <p className="text-sm font-medium text-muted">
            No transactions yet
          </p>
          <p className="mt-1 text-xs text-faint">
            Add your first transaction to start your dashboard.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-line-soft">
          {recent.map((transaction) => (
            <article
              key={transaction.id}
              className="flex items-center gap-3 py-3"
            >
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                  transaction.type === "income"
                    ? "bg-income-soft text-income-ink"
                    : "bg-expense-soft text-expense-ink"
                }`}
                aria-hidden="true"
              >
                {transaction.type === "income" ? "↗" : "↘"}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-ink">
                  {transaction.note?.trim() || transaction.category || "Transaction"}
                </p>
                <p className="mt-0.5 text-xs text-faint">
                  {transaction.category || "Uncategorized"} · {formatDate(transaction.date)}
                </p>
              </div>
              <p
                className={`shrink-0 text-sm font-bold ${
                  transaction.type === "income"
                    ? "text-income-ink"
                    : "text-expense-ink"
                }`}
              >
                {transaction.type === "income" ? "+" : "-"}
                {formatMoney(transaction.amount)}
              </p>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
