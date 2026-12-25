import { describe, expect, it } from "vitest";
import type { Transaction } from "../../types";
import { getBudgetStatuses, getMissingBudgets, setBudget } from "./budgetCalculations";

const expense = (amount: number, date: string, category: string) =>
  ({ id: `${date}${amount}`, type: "expense", amount, date, category }) satisfies Transaction;

describe("getBudgetStatuses", () => {
  it("counts only this month's expenses in the category", () => {
    const transactions: Transaction[] = [
      expense(60, "2026-02-01", "Food"),
      expense(30, "2026-02-02", "food "),
      expense(500, "2026-01-02", "Food"),
      expense(500, "2026-02-02", "Rent"),
      { ...expense(500, "2026-02-03", "Food"), type: "income" },
    ];
    expect(
      getBudgetStatuses([{ category: "Food", amount: 80 }], transactions, "2026-02"),
    ).toEqual([
      { category: "Food", amount: 80, spent: 90, remaining: -10, percentage: 112.5 },
    ]);
  });
});

it("keeps one budget per category", () => {
  const budgets = setBudget([{ category: "Food", amount: 1 }], {
    category: " food",
    amount: 2,
  });
  expect(budgets).toEqual([{ category: "Food", amount: 2 }]);
  expect(getMissingBudgets(budgets, [{ category: "FOOD", amount: 9 }])).toEqual([]);
});
