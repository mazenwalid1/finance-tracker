import { describe, expect, it } from "vitest";
import type { Transaction } from "../../../types";
import {
  getCategorySpending,
  getChartEnd,
  getMonthEnd,
  getComparison,
  getLastSixMonths,
  getMonthOptions,
  getMonthSummary,
  getPercentChange,
  getTotalBalance,
  shiftMonth,
} from "./financeCalculations";

let nextId = 0;
const tx = (
  type: Transaction["type"],
  amount: number,
  date: string,
  category = "Food",
): Transaction => ({ id: String(nextId++), type, amount, date, category });

const sample = [
  tx("income", 1000, "2026-02-01", "Salary"),
  tx("expense", 300, "2026-02-10", "Food"),
  tx("expense", 100, "2026-02-28", "Travel"),
  tx("income", 800, "2026-01-01", "Salary"),
  tx("expense", 200, "2026-01-31", "Food"),
];

describe("shiftMonth", () => {
  it("crosses year boundaries in both directions", () => {
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
    expect(shiftMonth("2025-12", 1)).toBe("2026-01");
  });
});

describe("summaries", () => {
  it("only counts transactions in the month", () => {
    expect(getMonthSummary(sample, "2026-02")).toEqual({
      income: 1000,
      expenses: 400,
      savings: 600,
    });
  });

  it("subtracts expenses from the all-time balance", () => {
    expect(getTotalBalance(sample)).toBe(1200);
  });

  it("returns six months, oldest first", () => {
    const series = getLastSixMonths(sample, "2026-02");
    expect(series.map((point) => point.month)).toEqual([
      "2025-09",
      "2025-10",
      "2025-11",
      "2025-12",
      "2026-01",
      "2026-02",
    ]);
    expect(series[5]).toEqual({ month: "2026-02", income: 1000, expenses: 400 });
  });

  it("finds the last day of a month", () => {
    expect(["2026-02", "2028-02", "2026-04", "2026-12"].map(getMonthEnd)).toEqual(
      ["2026-02-28", "2028-02-29", "2026-04-30", "2026-12-31"],
    );
  });

  it("keeps the chart still for every month it shows", () => {
    const end = (month: string) => getChartEnd(month, "2026-12");
    expect(["2026-07", "2026-10", "2026-12"].map(end)).toEqual(
      Array(3).fill("2026-12"),
    );
    expect(["2026-01", "2026-06"].map(end)).toEqual(["2026-06", "2026-06"]);
    expect(end("2025-12")).toBe("2025-12");
    expect(end("2027-02")).toBe("2027-02");
  });
});

describe("accuracy", () => {
  it("does not accumulate floating-point errors", () => {
    const list = [
      tx("income", 0.3, "2026-02-01"),
      tx("expense", 0.1, "2026-02-01"),
      tx("expense", 0.2, "2026-02-01"),
    ];
    expect(getMonthSummary(list, "2026-02")).toEqual({
      income: 0.3,
      expenses: 0.3,
      savings: 0,
    });
    expect(getTotalBalance(list)).toBe(0);
  });

  it("treats differently typed categories as one", () => {
    const list = [
      tx("expense", 10, "2026-02-01", "Food"),
      tx("expense", 5, "2026-02-02", "food "),
    ];
    expect(getCategorySpending(list, "2026-02")).toEqual([
      { category: "Food", amount: 15, percentage: 100 },
    ]);
  });

  it("does not call unchanged spending a decrease", () => {
    const list = [
      tx("expense", 10, "2026-01-01"),
      tx("expense", 10, "2026-02-01"),
    ];
    expect(getComparison(list, "2026-02", "expenses").percentChange).toBe(0);
  });
});

describe("getMonthOptions", () => {
  it("includes older and future months that have transactions", () => {
    const options = getMonthOptions(
      [tx("expense", 1, "2020-05-01"), tx("expense", 1, "2026-04-01")],
      "2026-02",
    );
    expect(options).toHaveLength(26);
    expect(options[0]).toBe("2026-04");
    expect(options.at(-1)).toBe("2020-05");
  });
});

describe("comparisons", () => {
  it("has no percentage when the previous month is zero", () => {
    expect(getPercentChange(10, 0)).toBeNull();
  });

  it("improves from a negative baseline as a positive change", () => {
    expect(getPercentChange(50, -100)).toBe(150);
  });

  it("compares with the previous month", () => {
    expect(getComparison(sample, "2026-02", "expenses")).toEqual({
      current: 400,
      previous: 200,
      percentChange: 100,
    });
  });
});

describe("getCategorySpending", () => {
  it("sorts by amount and ignores income", () => {
    expect(getCategorySpending(sample, "2026-02")).toEqual([
      { category: "Food", amount: 300, percentage: 75 },
      { category: "Travel", amount: 100, percentage: 25 },
    ]);
  });

  it("is empty when there are no expenses", () => {
    expect(getCategorySpending(sample, "2025-06")).toEqual([]);
  });
});
