import { categoryKey } from "../../../lib/categories";
import { sumMoney } from "../../../lib/money";
import type { Transaction } from "../../../types";
import type {
  CategorySpending,
  MonthComparison,
  MonthlySeriesPoint,
  MonthSummary,
} from "../types/analytics.types";

export const getMonthKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;

export const getSelectedMonthDate = (monthKey: string) => {
  const [year, month] = monthKey.split("-").map(Number);
  return new Date(year, month - 1, 1);
};

export const shiftMonth = (monthKey: string, offset: number) => {
  const date = getSelectedMonthDate(monthKey);
  date.setMonth(date.getMonth() + offset);
  return getMonthKey(date);
};

export const getMonthSummary = (
  transactions: Transaction[],
  monthKey: string,
): MonthSummary => {
  const monthTransactions = transactions.filter((transaction) =>
    transaction.date.startsWith(monthKey),
  );
  const total = (type: Transaction["type"]) =>
    sumMoney(
      monthTransactions
        .filter((transaction) => transaction.type === type)
        .map((transaction) => transaction.amount),
    );
  const income = total("income");
  const expenses = total("expense");

  return { income, expenses, savings: sumMoney([income, -expenses]) };
};

export const getTotalBalance = (transactions: Transaction[]) =>
  sumMoney(
    transactions.map((transaction) =>
      transaction.type === "income" ? transaction.amount : -transaction.amount,
    ),
  );

/** The last 24 months plus any other month that has transactions, newest first. */
export const getMonthOptions = (
  transactions: Transaction[],
  currentMonth: string,
) => {
  const months = new Set(
    Array.from({ length: 24 }, (_, index) => shiftMonth(currentMonth, -index)),
  );
  transactions.forEach(({ date }) => {
    if (/^\d{4}-\d{2}-/.test(date)) months.add(date.slice(0, 7));
  });
  return [...months].sort().reverse();
};

export const getPercentChange = (current: number, previous: number): number | null => {
  if (previous === 0) return null;
  return ((current - previous) / Math.abs(previous)) * 100;
};

export const getComparison = (
  transactions: Transaction[],
  monthKey: string,
  kind: "income" | "expenses" | "savings",
): MonthComparison => {
  const currentSummary = getMonthSummary(transactions, monthKey);
  const previousSummary = getMonthSummary(
    transactions,
    shiftMonth(monthKey, -1),
  );
  const current = currentSummary[kind];
  const previous = previousSummary[kind];
  return { current, previous, percentChange: getPercentChange(current, previous) };
};

/** The date of a month's last day. */
export const getMonthEnd = (monthKey: string) => {
  const [year, month] = monthKey.split("-").map(Number);
  return `${monthKey}-${new Date(year, month, 0).getDate()}`;
};

/**
 * The last month of the six-month chart that shows `monthKey`. Charts go back
 * from the current month in steps of six, so picking a month in one never
 * moves it.
 */
export const getChartEnd = (monthKey: string, currentMonth: string) => {
  if (monthKey > currentMonth) return monthKey;
  let end = currentMonth;
  while (monthKey < shiftMonth(end, -5)) end = shiftMonth(end, -6);
  return end;
};

export const getLastSixMonths = (
  transactions: Transaction[],
  endMonthKey: string,
): MonthlySeriesPoint[] =>
  Array.from({ length: 6 }, (_, index) => {
    const month = shiftMonth(endMonthKey, index - 5);
    const summary = getMonthSummary(transactions, month);
    return { month, income: summary.income, expenses: summary.expenses };
  });

export const getCategorySpending = (
  transactions: Transaction[],
  monthKey?: string,
): CategorySpending[] => {
  const expenseTransactions = transactions.filter(
    (transaction) =>
      transaction.type === "expense" &&
      (!monthKey || transaction.date.startsWith(monthKey)),
  );
  const groups = new Map<string, { category: string; amounts: number[] }>();

  expenseTransactions.forEach((transaction) => {
    const category = transaction.category.trim() || "Uncategorized";
    const key = categoryKey(category);
    const group = groups.get(key) ?? { category, amounts: [] };
    group.amounts.push(transaction.amount);
    groups.set(key, group);
  });

  const total = sumMoney(expenseTransactions.map(({ amount }) => amount));
  if (total === 0) return [];

  return Array.from(groups.values())
    .map(({ category, amounts }) => {
      const amount = sumMoney(amounts);
      return { category, amount, percentage: (amount / total) * 100 };
    })
    .sort((a, b) => b.amount - a.amount);
};
