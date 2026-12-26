import { categoryKey } from "../../lib/categories";
import type { Transaction } from "../../types";
import {
  HIDDEN_NAME,
  TRANSFER_ID,
  UNNAMED_SHOP,
  type BankTransaction,
} from "./parseBankMessages";

const KEYWORDS: [RegExp, string][] = [
  [/^salary$/i, "Salary"],
  [/\bATM/i, "Cash"],
  [/didi|uber|careem|indrive|swvl|metro|station|petrol|fuel/i, "Transport"],
  [/cinema/i, "Entertainment"],
  [/carrefour|spinneys|seoudi|hyperone|kazyon|market/i, "Groceries"],
  [/talabat|elmenus|restaurant|\brest\b|kufta|cafe|coffee|pizza|burger/i, "Food"],
  [/pharmacy|صيدلية/i, "Health"],
  [/vodafone|orange|etisalat|telecom/i, "Bills"],
];

const key = (note = "") => note.trim().toLocaleLowerCase();

/** Other transactions from the same shop that still have the old category. */
export const getSameShop = (transactions: Transaction[], before: Transaction) =>
  !key(before.note) ||
  before.note === HIDDEN_NAME ||
  before.note === UNNAMED_SHOP
    ? []
    : transactions.filter(
        (item) =>
          item.id !== before.id &&
          item.type === before.type &&
          key(item.note) === key(before.note) &&
          categoryKey(item.category) === categoryKey(before.category),
      );

/** Your last choice for the same shop or sender, then a guess from its name. */
export const suggestCategory = (
  { id, type, note, party }: BankTransaction,
  transactions: Transaction[],
) => {
  // Hidden names can be different people, so they say nothing about each other.
  if (note === HIDDEN_NAME) return "Transfers";
  if (note === UNNAMED_SHOP) return "Other";

  const last = transactions
    .filter((item) => item.type === type && key(item.note) === key(note))
    .sort((a, b) => b.date.localeCompare(a.date))[0];
  if (last) return last.category;
  if (party || id.startsWith(TRANSFER_ID)) return "Transfers";
  return KEYWORDS.find(([pattern]) => pattern.test(note))?.[1] ?? "Other";
};
