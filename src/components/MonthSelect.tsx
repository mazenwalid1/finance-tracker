import { useTransactions } from "../context/transactions-context";
import { getMonthOptions } from "../features/analytics/utils/financeCalculations";
import { useMonthStart } from "../features/month-start/month-start-context";
import { formatMonth } from "../lib/format";

export function MonthSelect({
  month,
  onChange,
}: {
  month: string;
  onChange: (month: string) => void;
}) {
  const { transactions } = useTransactions();
  const { startDay, currentMonth } = useMonthStart();

  return (
    <select
      aria-label="Month"
      value={month}
      onChange={(event) => onChange(event.target.value)}
      className="field w-auto!"
    >
      {getMonthOptions(transactions, currentMonth, startDay).map((item) => (
        <option key={item} value={item}>
          {formatMonth(item)}
        </option>
      ))}
    </select>
  );
}
