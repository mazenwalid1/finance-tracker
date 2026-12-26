import { useTransactions } from "../context/transactions-context";
import {
  getMonthKey,
  getMonthOptions,
} from "../features/analytics/utils/financeCalculations";
import { formatMonth } from "../lib/format";

export function MonthSelect({
  month,
  onChange,
}: {
  month: string;
  onChange: (month: string) => void;
}) {
  const { transactions } = useTransactions();

  return (
    <select
      aria-label="Month"
      value={month}
      onChange={(event) => onChange(event.target.value)}
      className="field w-auto!"
    >
      {getMonthOptions(transactions, getMonthKey(new Date())).map((item) => (
        <option key={item} value={item}>
          {formatMonth(item)}
        </option>
      ))}
    </select>
  );
}
