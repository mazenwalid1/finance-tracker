import { describe, expect, it } from "vitest";
import type { Transaction } from "../../types";
import { getBudgetStatuses } from "../budgets/budgetCalculations";
import {
  formatAbout,
  getBudgetWarnings,
  getForecast,
  getPace,
} from "./forecast";

const tx = (
  amount: number,
  date: string,
  category = "Food",
  type: Transaction["type"] = "expense",
): Transaction => ({
  id: `${date}-${amount}-${category}`,
  type,
  amount,
  date,
  category,
});
const day = (n: number) => `2026-12-${String(n).padStart(2, "0")}`;
/** One payment of `amount` on each day from the 1st to the `last`. */
const daily = (amount: number, last: number) =>
  Array.from({ length: last }, (_, index) => tx(amount, day(index + 1)));

const forecast = (transactions: Transaction[], today: string) =>
  getForecast(transactions, today, getPace(transactions, today));

describe("getForecast", () => {
  it("continues the everyday pace to the end of the month", () => {
    expect(forecast(daily(100, 10), day(10))).toEqual({
      total: 3100,
      perDay: 100,
      once: 0,
    });
  });

  it("counts big payments, future payments and no income only once", () => {
    const transactions = [
      ...daily(100, 10),
      tx(5000, day(2), "Rent"),
      tx(200, day(25)),
      tx(9000, day(3), "Salary", "income"),
    ];
    expect(forecast(transactions, day(10))).toEqual({
      total: 3100 + 5000 + 200,
      perDay: 100,
      once: 5200,
    });
  });

  it("judges size by earlier months too", () => {
    const before = Array.from({ length: 20 }, (_, index) =>
      tx(100, `2026-11-${String(index + 1).padStart(2, "0")}`),
    );
    const now = [10, 10, 10, 10, 300].map((amount, index) =>
      tx(amount, day(index + 1), `C${index}`),
    );
    expect(forecast([...before, ...now], day(10))!.once).toBe(0);
  });

  it("does not treat the days before the first transaction as free", () => {
    const transactions = daily(100, 24).slice(14);
    expect(forecast(transactions, day(24))!.perDay).toBe(100);
  });

  it("says nothing when it is too early", () => {
    expect(forecast(daily(100, 6), day(6))).toBeNull();
    expect(forecast(daily(100, 4), day(20))).toBeNull();
    expect(forecast([], day(20))).toBeNull();
  });
});

describe("getPace", () => {
  it("counts days across month lengths", () => {
    expect(getPace([], "2028-02-28")).toMatchObject({
      daysLeft: 1,
      monthEnd: "2028-02-29",
    });
    expect(getPace([], day(31)).daysLeft).toBe(0);
  });
});

describe("getBudgetWarnings", () => {
  const warn = (limit: number, last: number, today = last) => {
    const transactions = daily(100, last);
    return getBudgetWarnings(
      getBudgetStatuses(
        [{ category: "food", amount: limit }],
        transactions,
        "2026-12",
      ),
      day(today),
      getPace(transactions, day(today)),
    );
  };

  it("gives advice for a budget that is nearly used", () => {
    expect([...warn(1210, 10)]).toEqual([
      ["food", "About EGP\u00a010 a day for 21 more days."],
    ]);
  });

  it("has no advice once a budget or the month is over", () => {
    expect([...warn(900, 10)]).toEqual([["food", undefined]]);
    expect([...warn(1000, 10)]).toEqual([["food", undefined]]);
    expect([...warn(3500, 31)]).toEqual([["food", undefined]]);
  });

  it("warns early when the pace is too high", () => {
    expect([...warn(2000, 10)]).toEqual([
      ["food", "May run out around Dec 20 at this pace."],
    ]);
  });

  it("stays quiet when the budget will last or it is too early", () => {
    expect(warn(4000, 10).size).toBe(0);
    expect(warn(2000, 5).size).toBe(0);
  });
});

it("rounds estimates", () => {
  // Intl puts a no-break space after the currency.
  const about = (n: number) => formatAbout(n).replace(/\s/g, " ");
  expect([6234, 456, 12.4].map(about)).toEqual([
    "EGP 6,200",
    "EGP 460",
    "EGP 12",
  ]);
});
