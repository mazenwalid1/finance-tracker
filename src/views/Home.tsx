import type { Ref } from "react";
import { BackupReminder } from "../components/BackupReminder";
import { Section } from "../components/Section";
import { TransactionRow } from "../components/TransactionRow";
import { useTransactions } from "../context/transactions-context";
import { CategoryBars } from "../features/analytics/components/CategoryBars";
import { MonthHero } from "../features/analytics/components/MonthHero";
import {
  getCategorySpending,
  getComparison,
  getMonthOptions,
} from "../features/analytics/utils/financeCalculations";
import { BankSmsSettings } from "../features/bank-messages/BankSmsSettings";
import type { BankSms } from "../features/bank-messages/useBankSms";
import { BudgetRow } from "../features/budgets/BudgetRow";
import { getBudgetStatuses } from "../features/budgets/budgetCalculations";
import {
  getBudgetWarnings,
  getForecast,
  getPace,
} from "../features/forecast/forecast";
import { useBudgets } from "../features/budgets/budgets-context";
import { getBanks } from "../features/banks/banks";
import { BanksSection } from "../features/banks/BanksSection";
import { PeopleSection } from "../features/people/PeopleSection";
import { useMonthStart } from "../features/month-start/month-start-context";
import { usePeople } from "../features/people/people-context";
import { toLocalIsoDate } from "../lib/dates";
import type { Transaction } from "../types";

const link =
  "-mr-2 flex min-h-11 items-center rounded-xl px-2 font-medium text-brand hover:bg-sunk";

const CATEGORIES = 5;
const BUDGETS = 3;
const RECENT = 3;

export function Home({
  heroRef,
  bankSms,
  month,
  onMonthChange,
  onAdd,
  onEdit,
  onCategory,
  onBank,
  onPerson,
}: {
  heroRef: Ref<HTMLElement>;
  bankSms: BankSms;
  month: string;
  onMonthChange: (month: string) => void;
  onAdd: () => void;
  onEdit: (transaction: Transaction) => void;
  onCategory: (category: string) => void;
  onBank: (bank: string) => void;
  onPerson: (name: string) => void;
}) {
  const { transactions } = useTransactions();
  const { budgets } = useBudgets();
  const { isCounted } = usePeople();
  const { startDay, currentMonth } = useMonthStart();
  const counted = transactions.filter(isCounted);

  const budgetStatuses = getBudgetStatuses(budgets, counted, month, startDay);
  const today = toLocalIsoDate(new Date());
  const pace = month === currentMonth ? getPace(counted, today, startDay) : null;
  const warnings = pace && getBudgetWarnings(budgetStatuses, today, pace);
  // Every budget with a warning, then the most used ones.
  const topBudgets = [
    ...budgetStatuses.filter(({ category }) => warnings?.has(category)),
    ...budgetStatuses.filter(({ category }) => !warnings?.has(category)),
  ].slice(0, Math.max(BUDGETS, warnings?.size ?? 0));
  const categories = getCategorySpending(counted, month, startDay);
  const manyBanks = getBanks(transactions).length > 0;
  const recent = [...transactions]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, RECENT);

  return (
    <>
      <MonthHero
        ref={heroRef}
        month={month}
        months={getMonthOptions(transactions, currentMonth, startDay)}
        onMonthChange={onMonthChange}
        outlook={
          pace && pace.daysLeft > 0 && transactions.length > 0
            ? {
                monthEnd: pace.monthEnd,
                forecast: getForecast(counted, pace),
              }
            : undefined
        }
        income={getComparison(counted, month, "income", startDay)}
        expenses={getComparison(counted, month, "expenses", startDay)}
        savings={getComparison(counted, month, "savings", startDay)}
      />

      {transactions.length === 0 && bankSms.available ? (
        <div className="px-5 py-8 sm:px-8">
          <h2 className="mb-2 text-2xl font-semibold">
            {bankSms.on ? "Ready for your messages" : "Let your bank fill it in"}
          </h2>
          <BankSmsSettings bankSms={bankSms} />
          <div className="mt-8 border-t border-line pt-6">
            <p className="text-muted">Paid in cash, or use another bank?</p>
            <button
              type="button"
              onClick={onAdd}
              className="btn btn-quiet mt-3"
            >
              Add one yourself
            </button>
          </div>
        </div>
      ) : transactions.length === 0 ? (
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
                  <BudgetRow
                    key={budget.category}
                    budget={budget}
                    note={warnings?.get(budget.category)}
                  />
                ))}
              </ul>
            ) : (
              <p className="text-muted">
                Set a monthly limit to see how much is left.
              </p>
            )}
          </Section>

          <Section
            title="Where it went"
            action={
              <a href="#trends" className={link}>
                Trends
              </a>
            }
          >
            <CategoryBars
              data={categories.slice(0, CATEGORIES)}
              onSelect={onCategory}
            />
            {categories.length > CATEGORIES && (
              <a href="#trends" className={`${link} -ml-2 w-fit`}>
                Show all {categories.length}
              </a>
            )}
          </Section>

          <div className="empty:hidden lg:col-span-2">
            <BackupReminder />
          </div>

          <BanksSection
            transactions={counted}
            month={month}
            onBank={onBank}
          />

          <PeopleSection month={month} onPerson={onPerson} />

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
                  showBank={manyBanks}
                  onEdit={onEdit}
                />
              ))}
            </ul>
          </Section>

        </div>
      )}
    </>
  );
}
