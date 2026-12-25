import { lazy, useMemo, useState } from "react";
import { useTransactions } from "./context/transactions-context";
import { TransactionTable } from "./components/TransactionTable";
import { TransactionModal } from "./components/TransactionModal";
import { BankMessages } from "./features/bank-messages/BankMessages";
import { DataBackup } from "./components/DataBackup";
import { ThemeSelect } from "./components/ThemeSelect";
import { StorageAlert } from "./components/StorageAlert";
import { Budgets } from "./features/budgets/Budgets";
import { SummaryCards } from "./features/analytics/components/SummaryCards";
import { ChartBoundary } from "./features/analytics/components/ChartBoundary";
import { FinancialInsights } from "./features/analytics/components/FinancialInsights";
import { RecentTransactions } from "./transactions/components/RecentTransactions";
import { formatMonth } from "./lib/format";
import {
  getCategorySpending,
  getComparison,
  getFinancialInsights,
  getLastSixMonths,
  getMonthKey,
  getMonthOptions,
  getTotalBalance,
} from "./features/analytics/utils/financeCalculations";

// The chart library is most of the download, so it loads after the page shows.
const IncomeExpenseChart = lazy(() =>
  import("./features/analytics/components/IncomeExpenseChart").then((m) => ({
    default: m.IncomeExpenseChart,
  })),
);
const SpendingTrendsChart = lazy(() =>
  import("./features/analytics/components/SpendingTrendsChart").then((m) => ({
    default: m.SpendingTrendsChart,
  })),
);
const CategoryBreakdown = lazy(() =>
  import("./features/analytics/components/CategoryBreakdown").then((m) => ({
    default: m.CategoryBreakdown,
  })),
);

export default function App() {
  const {
    transactions,
    storageError,
    canResetStorage,
    clearUnreadableStorage,
  } = useTransactions();
  const [open, setOpen] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState(() =>
    getMonthKey(new Date()),
  );

  const monthOptions = useMemo(
    () => getMonthOptions(transactions, getMonthKey(new Date())),
    [transactions],
  );

  const balance = useMemo(() => getTotalBalance(transactions), [transactions]);
  const income = useMemo(
    () => getComparison(transactions, selectedMonth, "income"),
    [transactions, selectedMonth],
  );
  const expenses = useMemo(
    () => getComparison(transactions, selectedMonth, "expenses"),
    [transactions, selectedMonth],
  );
  const savings = useMemo(
    () => getComparison(transactions, selectedMonth, "savings"),
    [transactions, selectedMonth],
  );
  const monthlySeries = useMemo(
    () => getLastSixMonths(transactions, selectedMonth),
    [transactions, selectedMonth],
  );
  const categorySpending = useMemo(
    () => getCategorySpending(transactions, selectedMonth),
    [transactions, selectedMonth],
  );
  const insights = useMemo(
    () => getFinancialInsights(transactions, selectedMonth),
    [transactions, selectedMonth],
  );

  const scrollToTransactions = () => {
    document
      .getElementById("all-transactions")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <main className="min-h-screen bg-page px-4 py-6 text-ink sm:p-8">
      <div className="mx-auto max-w-7xl">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-muted">
              Finance tracker
            </p>
            <h1 className="text-[26px] font-bold">Dashboard</h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <ThemeSelect />
            <label className="sr-only" htmlFor="month-select">
              Select month
            </label>
            <select
              id="month-select"
              value={selectedMonth}
              onChange={(event) => setSelectedMonth(event.target.value)}
              className="min-h-11 rounded-xl border border-line-strong bg-surface px-3 text-sm font-medium text-muted"
            >
              {monthOptions.map((month) => (
                <option key={month} value={month}>
                  {formatMonth(month)}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="min-h-11 rounded-xl bg-brand-fill px-5 text-sm font-semibold text-white transition hover:bg-brand-fill-hover"
            >
              + Add transaction
            </button>
          </div>
        </header>

        {storageError && (
          <div className="mb-6">
            <StorageAlert
              message={storageError}
              onReset={canResetStorage ? clearUnreadableStorage : undefined}
            />
          </div>
        )}

        <div className="space-y-6">
          <SummaryCards
            balance={balance}
            income={income}
            expenses={expenses}
            savings={savings}
          />

          <div className="grid gap-6 xl:grid-cols-2">
            <section className="rounded-2xl border border-line bg-surface p-5">
              <div className="mb-2">
                <h2 className="text-base font-semibold">Income vs expenses</h2>
                <p className="mt-1 text-xs text-faint">
                  Last six months ending {formatMonth(selectedMonth)}
                </p>
              </div>
              <div className="mt-3 flex gap-4 text-xs text-faint">
                <span>
                  <span className="mr-1 inline-block h-2 w-2 rounded-full bg-income" />
                  Income
                </span>
                <span>
                  <span className="mr-1 inline-block h-2 w-2 rounded-full bg-expense" />
                  Expenses
                </span>
              </div>
              <ChartBoundary>
                <IncomeExpenseChart data={monthlySeries} />
              </ChartBoundary>
            </section>

            <section className="rounded-2xl border border-line bg-surface p-5">
              <h2 className="text-base font-semibold">Monthly spending</h2>
              <p className="mt-1 text-xs text-faint">
                Monthly expense pattern
              </p>
              <ChartBoundary>
                <SpendingTrendsChart data={monthlySeries} />
              </ChartBoundary>
            </section>
          </div>

          <div className="grid gap-6 xl:grid-cols-[1fr_1.25fr]">
            <section className="rounded-2xl border border-line bg-surface p-5">
              <h2 className="text-base font-semibold">Expenses by category</h2>
              <p className="mt-1 text-xs text-faint">
                {formatMonth(selectedMonth)}
              </p>
              <ChartBoundary>
                <CategoryBreakdown data={categorySpending} />
              </ChartBoundary>
            </section>
            <RecentTransactions onViewAll={scrollToTransactions} />
          </div>

          <Budgets month={selectedMonth} />

          <FinancialInsights insights={insights} />

          <section
            id="all-transactions"
            aria-labelledby="all-transactions-heading"
            className="scroll-mt-6 rounded-2xl border border-line bg-surface p-5"
          >
            <h2
              id="all-transactions-heading"
              className="mb-3 text-base font-semibold"
            >
              All transactions
            </h2>
            <TransactionTable />
          </section>

          <BankMessages />

          <DataBackup />
        </div>

        {open && <TransactionModal onClose={() => setOpen(false)} />}
      </div>
    </main>
  );
}
