import { describe, expect, it } from "vitest";
import type { Transaction } from "../types";
import {
  createBackup,
  getMissingTransactions,
  isBackupDue,
  parseBackup,
} from "./backup";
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
      people: [{ id: "p", name: "Sara", names: ["SARA A**"], excluded: true }],
    };
    expect(parseBackup(createBackup(backup))).toEqual(backup);
  });

  it("reads backups made before budgets and people existed", () => {
    const old = JSON.stringify({
      app: "finance-tracker",
      version: 1,
      transactions: [transaction],
    });
    expect(parseBackup(old)).toEqual({
      transactions: [transaction],
      budgets: [],
      people: [],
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
      createBackup({ transactions: [{ ...transaction, date: "2026-02-31" }], budgets: [], people: [] }),
      "damaged",
    ],
    [
      createBackup({ transactions: [{ ...transaction, amount: -1 }], budgets: [], people: [] }),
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

describe("month start in backups", () => {
  const empty = { transactions: [], budgets: [], people: [] };

  it("is kept, and checked", () => {
    const backup = { ...empty, monthStart: 29 };
    expect(parseBackup(createBackup(backup))).toEqual(backup);
    expect(() =>
      parseBackup(createBackup({ ...empty, monthStart: 40 })),
    ).toThrow("damaged settings");
  });
});

describe("createCsv", () => {
  it("quotes text and disarms formulas", () => {
    const csv = createCsv([{ ...transaction, note: '=SUM(A1) "x"', bank: "Arab Bank" }]);
    expect(csv.split("\r\n")[1]).toBe(
      `"2026-02-01","expense","Food","'=SUM(A1) ""x""","12.5","Arab Bank"`,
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

describe("isBackupDue", () => {
  const now = Date.UTC(2026, 5, 30);
  const daysAgo = (days: number) => now - days * 86_400_000;

  it.each([
    ["few transactions", null, 0, 9, false],
    ["never saved", null, 0, 10, true],
    ["saved recently", daysAgo(29), 0, 10, false],
    ["saved long ago", daysAgo(31), 0, 10, true],
    ["asked to wait", null, now + 1, 10, false],
  ])("%s", (_name, savedAt, snoozedUntil, count, due) => {
    expect(isBackupDue({ savedAt, snoozedUntil }, count, now)).toBe(due);
  });
});
