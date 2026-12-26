import { categoryKey } from "../../lib/categories";
import { sumMoney } from "../../lib/money";
import { getMonthOf } from "../../lib/months";
import type { Budget, Transaction } from "../../types";

export const isBudgetList = (value: unknown): value is Budget[] =>
  Array.isArray(value) &&
  value.every((item) => {
    if (typeof item !== "object" || item === null) return false;
    const { category, amount } = item as Record<string, unknown>;
    return (
      typeof category === "string" &&
      category.trim() !== "" &&
      typeof amount === "number" &&
      Number.isFinite(amount) &&
      amount > 0
    );
  });

/** Adds a budget, or replaces the one for the same category. */
export const setBudget = (budgets: Budget[], budget: Budget) => {
  const key = categoryKey(budget.category);
  return budgets.some((item) => categoryKey(item.category) === key)
    ? budgets.map((item) =>
        categoryKey(item.category) === key
          ? { ...item, amount: budget.amount }
          : item,
      )
    : [...budgets, { ...budget, category: budget.category.trim() }];
};

/** Incoming budgets for categories that have none yet. */
export const getMissingBudgets = (existing: Budget[], incoming: Budget[]) => {
  const seen = new Set(existing.map((item) => categoryKey(item.category)));
  return incoming.filter(({ category }) => {
    const key = categoryKey(category);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

export type BudgetStatus = Budget & {
  spent: number;
  remaining: number;
  /** Share of the budget used; above 100 when overspent. */
  percentage: number;
};

/** Budget use in one month, the most used first. */
export const getBudgetStatuses = (
  budgets: Budget[],
  transactions: Transaction[],
  monthKey: string,
  startDay = 1,
): BudgetStatus[] =>
  budgets
    .map((budget) => {
      const key = categoryKey(budget.category);
      const spent = sumMoney(
        transactions
          .filter(
            (transaction) =>
              transaction.type === "expense" &&
              getMonthOf(transaction.date, startDay) === monthKey &&
              categoryKey(transaction.category) === key,
          )
          .map((transaction) => transaction.amount),
      );
      return {
        ...budget,
        spent,
        remaining: sumMoney([budget.amount, -spent]),
        percentage: (spent / budget.amount) * 100,
      };
    })
    .sort((a, b) => b.percentage - a.percentage);
