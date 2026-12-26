import { getMissingTransactions } from "../../lib/backup";
import { getCategories, matchCategory } from "../../lib/categories";
import type { Transaction } from "../../types";
import { ONE_TIME_CODE, parseBankMessages } from "./parseBankMessages";
import { suggestCategory } from "./suggestCategory";

export type Sms = { sender: string; text: string; date: number };

/** Saved transactions that lack the bank or a name, with those added. */
export function readMissingDetails(
  messages: Sms[],
  transactions: Transaction[],
) {
  const details = new Map(
    messages.flatMap((sms) =>
      parseBankMessages(sms.text, new Date(sms.date)).found.map(
        ({ id, party, bank }) => [id, { party, bank }] as const,
      ),
    ),
  );
  return transactions.flatMap((item) => {
    const found = details.get(item.id);
    if (!found) return [];
    const party = item.party ?? found.party;
    const bank = item.bank ?? found.bank;
    if (party === item.party && bank === item.bank) return [];
    return [{ ...item, ...(party && { party }), bank }];
  });
}

/**
 * Finds new transactions in received SMS. A sender counts as a bank once one
 * of its messages was read, so other companies are never reported as unread.
 */
export function readBankSms(
  messages: Sms[],
  transactions: Transaction[],
  knownSenders: string[],
) {
  const senders = new Set(knownSenders);
  const parsed = messages.map((sms) => {
    const result = parseBankMessages(sms.text, new Date(sms.date));
    if (result.found.length + result.cancelled.length > 0) {
      senders.add(sms.sender);
    }
    return { sms, ...result };
  });

  // A cancellation is a separate, later message.
  const cancelled = new Set(parsed.flatMap((item) => item.cancelled));
  const categories = getCategories(transactions);
  const found = parsed.flatMap((item) =>
    item.found.map((transaction) => ({
      ...transaction,
      category: matchCategory(
        categories,
        suggestCategory(transaction, transactions),
      ),
    })),
  );

  return {
    added: getMissingTransactions(transactions, found).filter(
      ({ id }) => !cancelled.has(id),
    ),
    /** Saved transfers that the bank cancelled since. */
    removed: transactions.filter(({ id }) => cancelled.has(id)),
    senders: [...senders],
    unread: parsed
      .filter(
        ({ sms, unread }) =>
          unread.length > 0 &&
          senders.has(sms.sender) &&
          // The code and the amount can be on different lines.
          !ONE_TIME_CODE.test(sms.text),
      )
      .map(({ sms }) => sms),
  };
}
