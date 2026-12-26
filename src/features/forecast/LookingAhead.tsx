import { CircleAlert, TriangleAlert } from "lucide-react";
import { Section } from "../../components/Section";
import { formatDate } from "../../lib/format";
import type { Transaction } from "../../types";
import type { BudgetStatus } from "../budgets/budgetCalculations";
import {
  formatAbout,
  getBudgetWarnings,
  getForecast,
  getPace,
} from "./forecast";

/** The rest of the current month: likely spending and budgets to watch. */
export function LookingAhead({
  transactions,
  budgets,
  today,
}: {
  transactions: Transaction[];
  budgets: BudgetStatus[];
  today: string;
}) {
  const pace = getPace(transactions, today);
  const forecast = getForecast(transactions, today, pace);
  const warnings = getBudgetWarnings(budgets, today, pace);
  const { daysLeft, monthEnd } = pace;
  if (daysLeft === 0 && warnings.length === 0) return null;

  return (
    <Section title="Looking ahead">
      <div className="grid grid-cols-1 gap-x-14 gap-y-5 lg:grid-cols-2">
        {daysLeft > 0 &&
          (forecast ? (
            <div>
              <p className="text-muted">
                At this pace, by {formatDate(monthEnd)} you'll spend about
              </p>
              <p className="mt-1 text-3xl font-semibold">
                {formatAbout(forecast.total)}
              </p>
              <p className="mt-1 text-sm text-muted">
                About {formatAbout(forecast.perDay)} a day for {daysLeft} more{" "}
                {daysLeft === 1 ? "day" : "days"}.
                {forecast.once > 0 &&
                  ` ${formatAbout(forecast.once)} in big payments is counted once.`}
              </p>
            </div>
          ) : (
            <p className="text-muted">
              An estimate for this month appears here after a week and at least
              five everyday payments.
            </p>
          ))}
        {warnings.length > 0 && (
          <ul className="space-y-4">
            {warnings.map(({ category, level, title, detail }) => {
              const Icon = level === "over" ? CircleAlert : TriangleAlert;
              return (
                <li key={category} className="flex gap-3">
                  <Icon
                    size={22}
                    aria-hidden="true"
                    className={`mt-0.5 shrink-0 ${level === "over" ? "text-danger" : "text-warn"}`}
                  />
                  <div className="min-w-0">
                    <h3 className="font-medium break-words">{title}</h3>
                    <p className="text-sm text-muted">{detail}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Section>
  );
}
