import type { Transaction } from "../../types";
import type { BankTransaction } from "./parseBankMessages";

const KEYWORDS: [RegExp, string][] = [
  [/\bATM/i, "Cash"],
  [/didi|uber|careem|indrive|swvl|metro|station|petrol|fuel/i, "Transport"],
  [/cinema/i, "Entertainment"],
  [/carrefour|spinneys|seoudi|hyperone|kazyon|market/i, "Groceries"],
  [/talabat|elmenus|restaurant|cafe|coffee|pizza|burger/i, "Food"],
  [/pharmacy|صيدلية/i, "Health"],
  [/vodafone|orange|etisalat|telecom/i, "Bills"],
];

const key = (note = "") => note.trim().toLocaleLowerCase();

/** Your last choice for the same shop or sender, then a guess from its name. */
export const suggestCategory = (
  { type, note }: BankTransaction,
  transactions: Transaction[],
) => {
  const last = transactions
    .filter((item) => item.type === type && key(item.note) === key(note))
    .sort((a, b) => b.date.localeCompare(a.date))[0];
  if (last) return last.category;
  if (type === "income") return "Transfers";
  return KEYWORDS.find(([pattern]) => pattern.test(note))?.[1] ?? "Other";
};
