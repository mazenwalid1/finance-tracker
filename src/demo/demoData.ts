import { toLocalIsoDate } from "../lib/dates";
import type { Budget, Transaction } from "../types";

const MONTHS = 6;

type Entry = Omit<Transaction, "id" | "date">;

/** What the second bank is used for, so the demo has two. */
const SECOND_BANK = ["Food", "Transport", "Entertainment"];

const spent = (amount: number, category: string, note?: string): Entry => ({
  type: "expense",
  amount,
  category,
  note,
});

const transfer = (
  type: Transaction["type"],
  amount: number,
  name: string,
): Entry => ({ type, amount, category: "Transfers", note: name, party: name });

const FOOD = ["Corner Bakery", "Nile Grill", "Koshary House", "Cafe Lotus"];

/** Everything below is invented. `index` varies the amounts between months. */
const getEntries = (day: number, index: number): Entry[] => {
  const entries: Entry[] = [];
  const vary = ((day * 7 + index * 5) % 11) * 9;

  if (day === 1) {
    entries.push({
      type: "income",
      amount: 18500,
      category: "Salary",
      note: "Monthly salary",
    });
  }
  if (day === 2) entries.push(spent(4800, "Rent", "Flat"));
  if (day % 2 === 0) {
    entries.push(spent(62.5 + vary, "Food", FOOD[(day / 2) % FOOD.length]));
  }
  if (day % 3 === 1) entries.push(spent(38 + vary / 2, "Transport", "City Ride"));
  if (day % 8 === 5) entries.push(spent(395 + vary, "Groceries", "Green Market"));
  if (day === 5) entries.push(transfer("expense", 1000, "Mona Adel"));
  if (day === 9) entries.push(spent(265, "Bills", "Mobile and internet"));
  if (day === 10) entries.push(spent(1000, "Cash", "ATM"));
  if (day === 12) entries.push(spent(240 + vary, "Entertainment", "Star Cinema"));
  if (day === 13) entries.push(transfer("expense", 350, "Omar Samir"));
  if (day === 15) entries.push(transfer("income", 400, "Sara Nabil"));
  if (day === 16 && index % 2 === 1) {
    entries.push(spent(890, "Shopping", "Blue Door Clothing"));
  }
  if (day === 18) entries.push(spent(310 + vary, "Bills", "Electricity"));
  if (day === 21) entries.push(transfer("expense", 200, "Laila Fathy"));
  if (day === 24) entries.push(spent(180, "Entertainment", "Board game night"));
  return entries;
};

/** Six months up to today, so the demo never looks old. */
export const getDemoTransactions = (today: Date): Transaction[] => {
  const end = toLocalIsoDate(today);
  const transactions: Transaction[] = [];
  for (let index = 0; index < MONTHS; index++) {
    const first = new Date(
      today.getFullYear(),
      today.getMonth() - (MONTHS - 1 - index),
      1,
    );
    for (let day = 1; day <= 31; day++) {
      const date = new Date(first.getFullYear(), first.getMonth(), day);
      const iso = toLocalIsoDate(date);
      if (date.getMonth() !== first.getMonth() || iso > end) break;
      getEntries(day, index).forEach((entry, position) =>
        transactions.push({
          ...entry,
          id: `demo-${iso}-${position}`,
          date: iso,
          bank:
            SECOND_BANK.includes(entry.category) || entry.note === "Sara Nabil"
              ? "Al Ahly"
              : "Banque Misr",
        }),
      );
    }
  }
  return transactions;
};

const BUDGETS: Budget[] = [
  { category: "Food", amount: 1900 },
  { category: "Transport", amount: 800 },
  { category: "Groceries", amount: 1300 },
  { category: "Entertainment", amount: 550 },
];

/** Starting values for storage. */
export const getDemoItems = (today: Date) => ({
  transactions: JSON.stringify(getDemoTransactions(today)),
  budgets: JSON.stringify(BUDGETS),
  // No backup reminder: there is nothing to lose here.
  "backup-status": JSON.stringify({
    savedAt: today.getTime(),
    snoozedUntil: 0,
  }),
});

/** Bank messages in the real format, with invented details. */
export const getSampleMessages = (today: Date) => {
  const iso = toLocalIsoDate(today);
  const [year, month, day] = iso.split("-");
  return [
    `Thank you for using BM card ***0000 now Debited by 145.50 EGP at SAMPLE CAFE on ${day}/${month}/${year} ,available now EGP 5000.00`,
    `تم تنفيذ تحويل لحظي من حسابكم رقم xxx0000 بمبلغ 250 جم إلى OMAR SAMIR رقم مرجعي 900000000001 يوم ${iso} الساعه 14:30`,
  ].join("\n\n");
};
