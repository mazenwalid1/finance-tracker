import { categoryKey } from "../../lib/categories";
import { DAY_MS, toLocalIsoDate } from "../../lib/dates";
import { formatDate, formatMoney } from "../../lib/format";
import { sumMoney } from "../../lib/money";
import type { Transaction } from "../../types";
import type { BudgetStatus } from "../budgets/budgetCalculations";

/** Fewer days or payments than this say little about the rest of the month. */
const MIN_DAYS = 7;
const MIN_PAYMENTS = 5;
const MIN_CATEGORY_PAYMENTS = 3;
/** Payments this many times the usual size, like rent, are not repeated. */
const BIG = 5;
const USUAL_DAYS = 90;
const WARN_AT = 80;

const sum = (items: Transaction[]) => sumMoney(items.map((t) => t.amount));

/** A calendar day as UTC, so clock changes never add or lose a day. */
const toDay = (iso: string) => Date.parse(`${iso}T00:00:00Z`) / DAY_MS;
const addDays = (iso: string, days: number) =>
  new Date((toDay(iso) + days) * DAY_MS).toISOString().slice(0, 10);

const getMonthEnd = (iso: string) => {
  const [year, month] = iso.split("-").map(Number);
  return toLocalIsoDate(new Date(year, month, 0));
};

const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2
    ? sorted[middle]
    : (sorted[middle - 1] + sorted[middle]) / 2;
};

export type Pace = {
  monthEnd: string;
  /** Days after today. */
  daysLeft: number;
  /** Days of this month that have data, with today. */
  days: number;
  /** This month's payments, without the big ones and future dates. */
  everyday: Transaction[];
};

/** How this month's spending has gone up to `today`. */
export function getPace(transactions: Transaction[], today: string): Pace {
  const month = today.slice(0, 7);
  const monthEnd = getMonthEnd(today);
  // Someone who started on the 20th did not spend nothing until then.
  const start = transactions.reduce(
    (first, { date }) => (date < first ? date : first),
    today,
  );
  const firstDay = start > `${month}-01` ? start : `${month}-01`;

  const past = transactions.filter(
    ({ type, date }) => type === "expense" && date <= today,
  );
  const usual = past
    .filter(({ date }) => date > addDays(today, -USUAL_DAYS))
    .map(({ amount }) => amount);
  const limit = usual.length > 0 ? median(usual) * BIG : 0;

  return {
    monthEnd,
    daysLeft: toDay(monthEnd) - toDay(today),
    days: toDay(today) - toDay(firstDay) + 1,
    everyday: past.filter(
      ({ date, amount }) => date.startsWith(month) && amount <= limit,
    ),
  };
}

export type Forecast = {
  total: number;
  perDay: number;
  /** Big or future payments, counted once. */
  once: number;
};

/** This month's likely spending, or null when it is too early to say. */
export function getForecast(
  transactions: Transaction[],
  today: string,
  pace: Pace,
): Forecast | null {
  const { days, daysLeft, everyday } = pace;
  if (days < MIN_DAYS || everyday.length < MIN_PAYMENTS) return null;
  const month = today.slice(0, 7);
  const spent = sum(
    transactions.filter(
      ({ type, date }) => type === "expense" && date.startsWith(month),
    ),
  );
  const usual = sum(everyday);
  const perDay = usual / days;
  return {
    total: spent + perDay * daysLeft,
    perDay,
    once: sumMoney([spent, -usual]),
  };
}

export type BudgetWarning = {
  category: string;
  level: "over" | "near" | "pace";
  title: string;
  detail: string;
  /** What to add where the amount left is already shown. */
  note?: string;
};

const countDays = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;

/** Budgets that are used up, nearly used up, or will be before month end. */
export const getBudgetWarnings = (
  budgets: BudgetStatus[],
  today: string,
  { monthEnd, daysLeft, days, everyday }: Pace,
): BudgetWarning[] =>
  budgets.flatMap((budget): BudgetWarning[] => {
    const { category, amount, spent, remaining, percentage } = budget;
    const left = daysLeft > 0 ? `${countDays(daysLeft)} left` : "last day";
    if (percentage > 100) {
      return [
        {
          category,
          level: "over",
          title: `${category} is over budget`,
          detail: `${formatMoney(-remaining)} more than your limit, ${left}.`,
        },
      ];
    }
    if (percentage >= WARN_AT) {
      return [
        {
          category,
          level: "near",
          title: `${category}: ${Math.floor(percentage)}% used, ${left}`,
          detail:
            remaining === 0
              ? "Nothing left this month."
              : daysLeft > 0
                ? `${formatMoney(remaining)} left, about ${formatAbout(remaining / daysLeft)} a day.`
                : `${formatMoney(remaining)} left.`,
          note:
            remaining > 0 && daysLeft > 0
              ? `About ${formatAbout(remaining / daysLeft)} a day for ${daysLeft} more ${daysLeft === 1 ? "day" : "days"}.`
              : undefined,
        },
      ];
    }

    const payments = everyday.filter(
      (item) => categoryKey(item.category) === categoryKey(category),
    );
    if (days < MIN_DAYS || payments.length < MIN_CATEGORY_PAYMENTS) return [];
    const perDay = sum(payments) / days;
    const total = spent + perDay * daysLeft;
    if (total <= amount) return [];
    const runsOut = addDays(today, Math.ceil(remaining / perDay));
    const date = formatDate(runsOut < monthEnd ? runsOut : monthEnd);
    return [
      {
        category,
        level: "pace",
        title: `${category} may run out around ${date}`,
        note: `May run out around ${date} at this pace.`,
        detail: `At this pace, about ${formatAbout(total)} of ${formatMoney(amount)}.`,
      },
    ];
  });

/** An estimate without false precision: "EGP 6,200". */
export function formatAbout(amount: number) {
  const step = amount >= 1000 ? 100 : amount >= 100 ? 10 : 1;
  return formatMoney(Math.round(amount / step) * step).replace(/\.00$/, "");
}
