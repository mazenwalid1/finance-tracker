import type { Transaction } from "../types";

/** "Food", "food" and " Food " are the same category. */
export const categoryKey = (category: string) =>
  category.trim().toLocaleLowerCase();

/** One label per category, using the spelling that appears first. */
export const getCategories = (transactions: Transaction[]) => {
  const labels = new Map<string, string>();
  transactions.forEach(({ category }) => {
    const key = categoryKey(category);
    if (key && !labels.has(key)) labels.set(key, category.trim());
  });
  return [...labels.values()].sort((a, b) => a.localeCompare(b));
};
