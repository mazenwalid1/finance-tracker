import { BackupReminder } from "../components/BackupReminder";
import { Section } from "../components/Section";
import { TransactionRow } from "../components/TransactionRow";
import { useTransactions } from "../context/transactions-context";
import { CategoryBars } from "../features/analytics/components/CategoryBars";
import { FinancialInsights } from "../features/analytics/components/FinancialInsights";
import { MonthHero } from "../features/analytics/components/MonthHero";
import { SixMonths } from "../features/analytics/components/SixMonths";
import {
  getCategorySpending,
  getComparison,
  getFinancialInsights,
  getLastSixMonths,
  getMonthKey,
  getMonthOptions,
  getTotalBalance,
} from "../features/analytics/utils/financeCalculations";
import { BudgetRow } from "../features/budgets/BudgetRow";
import { getBudgetStatuses } from "../features/budgets/budgetCalculations";
import { LookingAhead } from "../features/forecast/LookingAhead";
import { useBudgets } from "../features/budgets/budgets-context";
import { PeopleSection } from "../features/people/PeopleSection";
import { usePeople } from "../features/people/people-context";
import { toLocalIsoDate } from "../lib/dates";
import type { Transaction } from "../types";

const link =
  "-mr-2 flex min-h-11 items-center rounded-xl px-2 font-medium text-brand hover:bg-sunk";

export function Home({
  month,
  onMonthChange,
  onAdd,
  onEdit,
  onCategory,
  onPerson,
}: {
  month: string;
  onMonthChange: (month: string) => void;
  onAdd: () => void;
  onEdit: (transaction: Transaction) => void;
  onCategory: (category: string) => void;
  onPerson: (name: string) => void;
}) {
  const { transactions } = useTransactions();
  const { budgets } = useBudgets();
  const { isCounted } = usePeople();
  const counted = transactions.filter(isCounted);

  const insights = getFinancialInsights(counted, month);
  const budgetStatuses = getBudgetStatuses(budgets, counted, month);
  const topBudgets = budgetStatuses.slice(0, 3);
  const today = toLocalIsoDate(new Date());
  const recent = [...transactions]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 5);

  return (
    <>
      <MonthHero
        month={month}
        months={getMonthOptions(transactions, getMonthKey(new Date()))}
        onMonthChange={onMonthChange}
        balance={getTotalBalance(counted)}
        income={getComparison(counted, month, "income")}
        expenses={getComparison(counted, month, "expenses")}
        savings={getComparison(counted, month, "savings")}
      />

      {transactions.length === 0 ? (
        <div className="px-5 py-12 sm:px-8 lg:px-0">
          <h2 className="text-2xl font-semibold">Start with one transaction</h2>
          <p className="mt-2 max-w-prose text-muted">
            Add something you bought today, or paste the messages your bank
            already sent you.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button type="button" onClick={onAdd} className="btn btn-primary">
              Add your first one
            </button>
            <a href="#activity" className="btn btn-quiet">
              Use bank messages
            </a>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-x-14 gap-y-10 px-5 py-8 sm:px-8 lg:grid-cols-2 lg:px-0 lg:py-10">
          <div className="empty:hidden lg:col-span-2">
            <BackupReminder />
          </div>
          {today.startsWith(month) && (
            <div className="empty:hidden lg:col-span-2">
              <LookingAhead
                transactions={counted}
                budgets={budgetStatuses}
                today={today}
              />
            </div>
          )}
          <Section title="Where it went">
            <CategoryBars
              data={getCategorySpending(counted, month)}
              onSelect={onCategory}
            />
          </Section>

          <PeopleSection month={month} onPerson={onPerson} />

          <Section title="Last six months">
            <SixMonths
              data={getLastSixMonths(counted, month)}
              month={month}
              onSelect={onMonthChange}
            />
          </Section>

          <Section
            title="Recent"
            action={
              <a href="#activity" className={link}>
                See all
              </a>
            }
          >
            <ul>
              {recent.map((transaction) => (
                <TransactionRow
                  key={transaction.id}
                  transaction={transaction}
                  showDate
                  onEdit={onEdit}
                />
              ))}
            </ul>
          </Section>

          <div className="space-y-10">
            <Section
              title="Budgets"
              action={
                <a href="#budgets" className={link}>
                  {topBudgets.length > 0 ? "Manage" : "Set one"}
                </a>
              }
            >
              {topBudgets.length > 0 ? (
                <ul className="space-y-5">
                  {topBudgets.map((budget) => (
                    <BudgetRow key={budget.category} budget={budget} />
                  ))}
                </ul>
              ) : (
                <p className="text-muted">
                  Set a monthly limit to see how much is left.
                </p>
              )}
            </Section>

            {insights.length > 0 && (
              <Section title="Worth knowing">
                <FinancialInsights insights={insights} />
              </Section>
            )}
          </div>
        </div>
      )}
    </>
  );
}
