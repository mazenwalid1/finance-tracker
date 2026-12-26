import { sumMoney } from "../../lib/money";
import { getMonthOf } from "../../lib/months";
import type { Transaction } from "../../types";

/** Stands for transactions without a bank, such as ones added by hand. */
export const NO_BANK = "none";

export const bankLabel = (bank: string) => (bank === NO_BANK ? "No bank" : bank);

export const isFromBank = (transaction: Transaction, bank: string) =>
  (transaction.bank ?? NO_BANK) === bank;

/** Your banks. With one or none, there is nothing to tell apart. */
export const getBanks = (transactions: Transaction[]) => {
  const banks = new Set(transactions.flatMap(({ bank }) => bank ?? []));
  return banks.size > 1 ? [...banks].sort() : [];
};

export type BankMonth = { bank: string; income: number; expenses: number };

/** What came in and was spent at each bank in one month. */
export const getBankMonths = (
  transactions: Transaction[],
  month: string,
  startDay = 1,
): BankMonth[] => {
  const items = transactions.filter(
    ({ date }) => getMonthOf(date, startDay) === month,
  );
  return [...getBanks(transactions), NO_BANK].flatMap((bank) => {
    const own = items.filter((item) => isFromBank(item, bank));
    if (own.length === 0) return [];
    const total = (type: Transaction["type"]) =>
      sumMoney(
        own.filter((item) => item.type === type).map(({ amount }) => amount),
      );
    return [{ bank, income: total("income"), expenses: total("expense") }];
  });
};
