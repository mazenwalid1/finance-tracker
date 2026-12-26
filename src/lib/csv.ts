import type { Transaction } from "../types";

const escapeCell = (value: string | number) => {
  let text = String(value);
  // Stops spreadsheets from running text as a formula.
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`;
  }
  return `"${text.replaceAll('"', '""')}"`;
};

export const createCsv = (transactions: Transaction[]) => {
  const rows = [
    ["Date", "Type", "Category", "Note", "Amount", "Bank"],
    ...transactions.map(({ date, type, category, note, amount, bank }) => [
      date,
      type,
      category,
      note ?? "",
      amount,
      bank ?? "",
    ]),
  ];
  // The byte order mark makes Excel read the file as UTF-8.
  return `\uFEFF${rows.map((row) => row.map(escapeCell).join(",")).join("\r\n")}`;
};
