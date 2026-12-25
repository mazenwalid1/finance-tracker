import { useCallback, useMemo, useState } from "react";
import { useTransactions } from "../context/transactions-context";
import { categoryKey, getCategories } from "../lib/categories";
import { createCsv } from "../lib/csv";
import { downloadFile } from "../lib/download";
import { formatDate, formatMoney } from "../lib/format";
import { sumMoney } from "../lib/money";
import type { Transaction, TransactionType } from "../types";
import { TransactionModal } from "./TransactionModal";
import { UndoToast } from "./UndoToast";

export function TransactionTable() {
  const { transactions, remove, restore } = useTransactions();
  const [search, setSearch] = useState("");
  const [type, setType] = useState<TransactionType | "">("");
  const [selectedCategory, setCategory] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [deleted, setDeleted] = useState<Transaction | null>(null);
  const [exportMessage, setExportMessage] = useState<{
    text: string;
    error: boolean;
  } | null>(null);

  const categories = useMemo(
    () => getCategories(transactions),
    [transactions],
  );
  // Ignore a selected category once its last transaction is gone.
  const category = categories.includes(selectedCategory)
    ? selectedCategory
    : "";
  const filteredTransactions = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();

    return [...transactions]
      .filter((transaction) => {
        const searchableText = [
          transaction.note ?? "",
          transaction.category,
          transaction.type,
          transaction.date,
          String(transaction.amount),
        ]
          .join(" ")
          .toLocaleLowerCase();

        return (
          (!query || searchableText.includes(query)) &&
          (!type || transaction.type === type) &&
          (!category || 
            categoryKey(transaction.category) === categoryKey(category)) &&
          (!dateFrom || transaction.date >= dateFrom) &&
          (!dateTo || transaction.date <= dateTo)
        );
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [category, dateFrom, dateTo, search, transactions, type]);

  const total = sumMoney(
    filteredTransactions.map((t) => (t.type === "income" ? t.amount : -t.amount)),
  );
  const hasFilters = Boolean(search || type || category || dateFrom || dateTo);

  const clearFilters = () => {
    setSearch("");
    setType("");
    setCategory("");
    setDateFrom("");
    setDateTo("");
  };

  const closeToast = useCallback(() => setDeleted(null), []);

  const deleteTransaction = (transaction: Transaction) => {
    remove(transaction.id);
    setDeleted(transaction);
  };

  const exportCsv = () => {
    try {
      downloadFile(
        "finance-tracker-transactions.csv",
        createCsv(filteredTransactions),
        "text/csv;charset=utf-8",
      );
      setExportMessage({ text: "CSV download started.", error: false });
    } catch (error) {
      console.error("Failed to export transactions to CSV.", error);
      setExportMessage({
        text: "Could not download the CSV. Please try again.",
        error: true,
      });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="grid flex-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <label className="flex flex-col gap-1 text-xs font-medium text-[#55615B]">
            Search transactions
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Note, category, amount..."
              className="min-h-10 rounded-lg border border-[#CBD1CB] bg-white px-3 text-sm font-normal"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs font-medium text-[#55615B]">
            Type
            <select
              value={type}
              onChange={(event) =>
                setType(event.target.value as TransactionType | "")
              }
              className="min-h-10 rounded-lg border border-[#CBD1CB] bg-white px-3 text-sm font-normal"
            >
              <option value="">All types</option>
              <option value="income">Income</option>
              <option value="expense">Expense</option>
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs font-medium text-[#55615B]">
            Category
            <select
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              className="min-h-10 rounded-lg border border-[#CBD1CB] bg-white px-3 text-sm font-normal"
            >
              <option value="">All categories</option>
              {categories.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs font-medium text-[#55615B]">
            Date from
            <input
              type="date"
              value={dateFrom}
              max={dateTo || undefined}
              onChange={(event) => {
                if (!dateTo || event.target.value <= dateTo) {
                  setDateFrom(event.target.value);
                }
              }}
              className="min-h-10 rounded-lg border border-[#CBD1CB] bg-white px-3 text-sm font-normal"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs font-medium text-[#55615B]">
            Date to
            <input
              type="date"
              value={dateTo}
              min={dateFrom || undefined}
              onChange={(event) => {
                if (!dateFrom || event.target.value >= dateFrom) {
                  setDateTo(event.target.value);
                }
              }}
              className="min-h-10 rounded-lg border border-[#CBD1CB] bg-white px-3 text-sm font-normal"
            />
          </label>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          disabled={filteredTransactions.length === 0}
          className="disabled:cursor-not-allowed disabled:opacity-50 min-h-10 rounded-lg border border-[#CBD1CB] px-3 text-sm font-semibold text-[#0F6E8C] hover:bg-[#F5F6F3]"
        >
          Export CSV
        </button>
      </div>
      {exportMessage && (
        <p
          role={exportMessage.error ? "alert" : "status"}
          className={`text-sm ${exportMessage.error ? "text-[#9A4A06]" : "text-[#55615B]"}`}
        >
          {exportMessage.text}
        </p>
      )}

      {transactions.length > 0 && (
        <div className="flex min-h-10 flex-wrap items-center gap-x-3 text-sm text-[#55615B]">
          <p>
            {filteredTransactions.length} of {transactions.length} shown · Net{" "}
            {formatMoney(total)}
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="min-h-10 font-semibold text-[#0F6E8C] hover:text-[#094D63]"
            >
              Clear filters
            </button>
          )}
        </div>
      )}

      {filteredTransactions.length === 0 ? (
        <p className="py-4 text-sm text-[#55615B]">
          {transactions.length === 0
            ? "No transactions yet. Add your first one."
            : "No transactions match these filters."}
        </p>
      ) : (
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[480px] text-sm">
            <thead>
              <tr className="text-left text-[#55615B]">
                <th className="py-2 font-medium">Date</th>
                <th className="font-medium">Note</th>
                <th className="font-medium">Category</th>
                <th className="text-right font-medium">Amount</th>
                <th>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredTransactions.map((t) => (
                <tr key={t.id} className="border-t border-[#E3E6E1]">
                  <td className="py-3">{formatDate(t.date)}</td>
                  <td>{t.note || "-"}</td>
                  <td>{t.category}</td>
                  <td
                    className={`text-right ${t.type === "income" ? "text-[#0F6E8C]" : "text-[#9A4A06]"}`}
                  >
                    {t.type === "income" ? "+" : "-"}
                    {formatMoney(t.amount)}
                  </td>
                  <td className="text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => setEditing(t)}
                      aria-label={`Edit ${t.note || t.category}`}
                      className="min-h-10 px-2 font-semibold text-[#0F6E8C] hover:text-[#094D63]"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteTransaction(t)}
                      aria-label={`Delete ${t.note || t.category}`}
                      className="min-h-10 px-2 text-[#55615B] hover:text-[#9A4A06]"
                    >
                      ✕
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <TransactionModal
          transaction={editing}
          onClose={() => setEditing(null)}
        />
      )}
      {deleted && (
        <UndoToast
          key={deleted.id}
          message={`Deleted ${deleted.note || deleted.category}`}
          onUndo={() => {
            restore([deleted]);
            setDeleted(null);
          }}
          onClose={closeToast}
        />
      )}
    </div>
  );
}
