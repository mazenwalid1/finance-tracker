import { describe, expect, it } from "vitest";
import { parseBankMessages } from "../features/bank-messages/parseBankMessages";
import { getForecast, getPace } from "../features/forecast/forecast";
import { toLocalIsoDate } from "../lib/dates";
import { isTransactionList } from "../lib/transactions";
import { getDemoTransactions, getSampleMessages } from "./demoData";

const DAYS = [
  new Date(2026, 11, 26),
  new Date(2027, 0, 1),
  new Date(2027, 1, 28),
  new Date(2028, 1, 29),
  new Date(2027, 4, 31),
];

describe("demo data", () => {
  it.each(DAYS)("covers six months and nothing after %s", (today) => {
    const list = getDemoTransactions(today);
    expect(isTransactionList(list)).toBe(true);
    expect(new Set(list.map(({ id }) => id)).size).toBe(list.length);
    expect(new Set(list.map(({ date }) => date.slice(0, 7))).size).toBe(6);
    expect(list.every(({ date }) => date <= toLocalIsoDate(today))).toBe(true);
  });

  it("is enough for a forecast later in the month", () => {
    const list = getDemoTransactions(DAYS[0]);
    const today = toLocalIsoDate(DAYS[0]);
    expect(getForecast(list, today, getPace(list, today))).not.toBeNull();
  });

  it("has sample messages the app can read", () => {
    const { found, unread } = parseBankMessages(getSampleMessages(DAYS[0]));
    expect(found.map(({ amount, date }) => [amount, date])).toEqual([
      [145.5, "2026-12-26"],
      [250, "2026-12-26"],
    ]);
    expect(unread).toEqual([]);
  });
});
