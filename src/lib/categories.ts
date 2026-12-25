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

/** The existing spelling of a category, or the new one when there is none. */
export const matchCategory = (categories: string[], category: string) =>
  categories.find((item) => categoryKey(item) === categoryKey(category)) ??
  category;

/** Category labels, the most used first. */
export const getCategoriesByUse = (transactions: Transaction[]) => {
  const uses = new Map<string, number>();
  transactions.forEach(({ category }) => {
    const key = categoryKey(category);
    uses.set(key, (uses.get(key) ?? 0) + 1);
  });
  return getCategories(transactions).sort(
    (a, b) => uses.get(categoryKey(b))! - uses.get(categoryKey(a))!,
  );
};
