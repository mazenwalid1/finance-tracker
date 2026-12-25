import { describe, expect, it } from "vitest";
import type { Transaction } from "../types";
import { createBackup, getMissingTransactions, parseBackup } from "./backup";
import { createCsv } from "./csv";
import { formatAxisAmount } from "./format";

const transaction: Transaction = {
  id: "a",
  type: "expense",
  amount: 12.5,
  category: "Food",
  date: "2026-02-01",
};

describe("backup", () => {
  it("round-trips transactions", () => {
    const backup = {
      transactions: [transaction],
      budgets: [{ category: "Food", amount: 100 }],
    };
    expect(parseBackup(createBackup(backup))).toEqual(backup);
  });

  it("reads backups made before budgets existed", () => {
    const old = JSON.stringify({
      app: "finance-tracker",
      version: 1,
      transactions: [transaction],
    });
    expect(parseBackup(old)).toEqual({
      transactions: [transaction],
      budgets: [],
    });
  });

  it.each([
    ["not json", "not a Finance Tracker backup"],
    ["null", "not a Finance Tracker backup"],
    ["[]", "not a Finance Tracker backup"],
    [
      JSON.stringify({ app: "finance-tracker", version: 99 }),
      "different version",
    ],
    [
      createBackup({ transactions: [{ ...transaction, date: "2026-02-31" }], budgets: [] }),
      "damaged",
    ],
    [
      createBackup({ transactions: [{ ...transaction, amount: -1 }], budgets: [] }),
      "damaged",
    ],
  ])("rejects %s", (text, message) => {
    expect(() => parseBackup(text)).toThrow(message);
  });

  it("skips saved and repeated ids", () => {
    const other = { ...transaction, id: "b" };
    expect(
      getMissingTransactions([transaction], [transaction, other, other]),
    ).toEqual([other]);
  });
});

describe("createCsv", () => {
  it("quotes text and disarms formulas", () => {
    const csv = createCsv([{ ...transaction, note: '=SUM(A1) "x"' }]);
    expect(csv.split("\r\n")[1]).toBe(
      `"2026-02-01","expense","Food","'=SUM(A1) ""x""","12.5"`,
    );
  });
});

describe("formatAxisAmount", () => {
  it("does not round small amounts to thousands", () => {
    expect([0, 500, 1500, 20000].map(formatAxisAmount)).toEqual([
      "0",
      "500",
      "1.5K",
      "20K",
    ]);
  });
});
