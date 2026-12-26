import { ChevronLeft } from "lucide-react";
import { MonthSelect } from "../components/MonthSelect";
import { Section } from "../components/Section";
import { useTransactions } from "../context/transactions-context";
import { CategoryBars } from "../features/analytics/components/CategoryBars";
import { SixMonths } from "../features/analytics/components/SixMonths";
import {
  getCategorySpending,
  getChartEnd,
  getLastSixMonths,
  getTotalBalance,
} from "../features/analytics/utils/financeCalculations";
import { useMonthStart } from "../features/month-start/month-start-context";
import { MonthDates } from "../features/month-start/MonthDates";
import { usePeople } from "../features/people/people-context";
import { formatMoney, formatMonth } from "../lib/format";

export function Trends({
  month,
  onMonthChange,
  onCategory,
}: {
  month: string;
  onMonthChange: (month: string) => void;
  onCategory: (category: string) => void;
}) {
  const { transactions } = useTransactions();
  const { isCounted } = usePeople();
  const counted = transactions.filter(isCounted);
  const { startDay, currentMonth } = useMonthStart();
  const chartEnd = getChartEnd(month, currentMonth);

  return (
    <div className="px-5 py-6 sm:px-8 lg:px-0 lg:py-4">
      <a
        href="#home"
        className="-ml-2 flex min-h-11 w-fit items-center gap-1 rounded-xl pr-2 font-medium text-brand hover:bg-sunk lg:hidden"
      >
        <ChevronLeft size={20} aria-hidden="true" />
        Home
      </a>
      <div className="mb-6">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-3xl font-semibold">Trends</h1>
          <MonthSelect month={month} onChange={onMonthChange} />
        </div>
        <MonthDates month={month} className="mt-1 text-right text-muted" />
      </div>
      <div className="grid grid-cols-1 gap-x-14 gap-y-10 lg:grid-cols-2">
        <Section title={
            chartEnd === currentMonth
              ? "Last six months"
              : `Six months to ${formatMonth(chartEnd)}`
          }>
          <SixMonths
            data={getLastSixMonths(counted, chartEnd, startDay)}
            month={month}
            onSelect={onMonthChange}
          />
        </Section>
        <Section title={`Where it went in ${formatMonth(month)}`}>
          <CategoryBars
            data={getCategorySpending(counted, month, startDay)}
            onSelect={onCategory}
          />
        </Section>
        <Section title="All-time balance">
          <p className="text-2xl font-semibold">
            {formatMoney(getTotalBalance(counted))}
          </p>
          <p className="mt-1 text-sm text-muted">
            Everything that came in, minus everything you spent.
          </p>
        </Section>
      </div>
    </div>
  );
}
