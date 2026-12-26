import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Ref } from "react";
import { Khayamiya } from "../../../components/Khayamiya";
import { Money } from "../../../components/Money";
import { formatDate, formatMoney, formatMonth } from "../../../lib/format";
import { formatAbout, type Forecast } from "../../forecast/forecast";
import { MonthDates } from "../../month-start/MonthDates";
import type { MonthComparison } from "../types/analytics.types";

const describeChange = ({ percentChange }: MonthComparison) => {
  if (percentChange === null) return "Nothing to compare yet";
  const change = Math.round(percentChange);
  if (change === 0) return "Same as last month";
  return `${Math.abs(change)}% ${change > 0 ? "more" : "less"} than last month`;
};

const stepButton =
  "flex size-11 items-center justify-center rounded-xl hover:bg-white/10 disabled:opacity-35 disabled:hover:bg-transparent";

/** What this month is heading for. `forecast` is null while it is too early. */
export type Outlook = { monthEnd: string; forecast: Forecast | null };

export function MonthHero({
  ref,
  month,
  months,
  onMonthChange,
  outlook,
  income,
  expenses,
  savings,
}: {
  ref?: Ref<HTMLElement>;
  month: string;
  /** Newest first. */
  months: string[];
  onMonthChange: (month: string) => void;
  /** Only for the current month. */
  outlook?: Outlook;
  income: MonthComparison;
  expenses: MonthComparison;
  savings: MonthComparison;
}) {
  const index = months.indexOf(month);
  const older = months[index + 1];
  const newer = months[index - 1];
  const over = savings.current < 0;
  const spentShare =
    income.current > 0 ? (expenses.current / income.current) * 100 : null;

  return (
    <section
      ref={ref}
      aria-label="Month summary"
      className="relative overflow-hidden bg-hero text-white lg:rounded-3xl"
    >
      <Khayamiya className="absolute top-0 right-0 h-64 w-64 [mask-image:radial-gradient(circle_at_top_right,black_30%,transparent_68%)] sm:h-full sm:w-1/2 sm:[mask-image:linear-gradient(to_left,black_15%,transparent_85%)]" />
      <div className="relative mx-auto max-w-5xl px-5 pt-[calc(1rem+env(safe-area-inset-top))] pb-7 sm:px-8 lg:pt-6 lg:pb-9">
        <div className="-ml-3 flex items-center">
          <button
            type="button"
            aria-label="Previous month"
            disabled={!older}
            onClick={() => onMonthChange(older)}
            className={stepButton}
          >
            <ChevronLeft size={22} aria-hidden="true" />
          </button>
          <select
            aria-label="Month"
            value={month}
            onChange={(event) => onMonthChange(event.target.value)}
            className="min-h-11 appearance-none rounded-xl bg-transparent px-2 text-center font-medium hover:bg-white/10"
          >
            {months.map((item) => (
              <option key={item} value={item}>
                {formatMonth(item)}
              </option>
            ))}
          </select>
          <button
            type="button"
            aria-label="Next month"
            disabled={!newer}
            onClick={() => onMonthChange(newer)}
            className={stepButton}
          >
            <ChevronRight size={22} aria-hidden="true" />
          </button>
        </div>
        <MonthDates month={month} className="text-hero-soft" />

        <h1 className="mt-5 text-hero-soft">
          {over ? "Spent more than came in, by" : "Left this month"}
        </h1>
        <p className="mt-1 text-[clamp(2.75rem,13vw,4.5rem)] leading-none font-semibold tracking-tight">
          <Money value={Math.abs(savings.current)} />
        </p>

        {spentShare !== null && (
          <div className="mt-6 max-w-md">
            <div className="h-2.5 overflow-hidden rounded-full bg-white/25">
              <div
                className="h-full rounded-full bg-expense"
                style={{ width: `${Math.min(spentShare, 100)}%` }}
              />
            </div>
            <p className="mt-2 text-sm text-hero-soft">
              {Math.round(spentShare)}% of what came in is spent
            </p>
          </div>
        )}

        <dl className="mt-6 grid max-w-2xl grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3">
          {[
            ["Came in", formatMoney(income.current), describeChange(income)],
            ["Spent", formatMoney(expenses.current), describeChange(expenses)],
          ].map(([label, value, detail]) => (
            <div key={label}>
              <dt className="text-sm text-hero-soft">{label}</dt>
              <dd className="mt-0.5 text-lg font-medium">{value}</dd>
              <dd className="text-[13px] text-hero-soft">{detail}</dd>
            </div>
          ))}
          {outlook && (
            <div className="col-span-2 sm:col-span-1">
              <dt className="text-sm text-hero-soft">
                Likely spent by {formatDate(outlook.monthEnd)}
              </dt>
              <dd className="mt-0.5 text-lg font-medium">
                {outlook.forecast
                  ? `About ${formatAbout(outlook.forecast.total)}`
                  : "Too early to say"}
              </dd>
              <dd className="text-[13px] text-hero-soft">
                {outlook.forecast
                  ? `${formatAbout(outlook.forecast.perDay)} a day${outlook.forecast.once > 0 ? ", with big payments counted once" : ""}`
                  : "Needs a week and five everyday payments"}
              </dd>
            </div>
          )}
        </dl>
      </div>
    </section>
  );
}
