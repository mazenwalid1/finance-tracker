import {
  ChevronLeft,
  ChevronRight,
  Download,
  MessageSquareText,
  Search,
} from "lucide-react";
import { useMemo, useState } from "react";
import { TransactionRow } from "../components/TransactionRow";
import { useTransactions } from "../context/transactions-context";
import { BankMessages } from "../features/bank-messages/BankMessages";
import { UnreadBankSms } from "../features/bank-messages/UnreadBankSms";
import type { BankSms } from "../features/bank-messages/useBankSms";
import {
  bankLabel,
  getBanks,
  isFromBank,
  NO_BANK,
} from "../features/banks/banks";
import { usePeople } from "../features/people/people-context";
import type { ActivityFilter } from "../hooks/useRoute";
import { categoryKey, getCategories } from "../lib/categories";
import { createCsv } from "../lib/csv";
import { downloadFile } from "../lib/download";
import { formatDate, formatDay, formatMoney } from "../lib/format";
import { sumMoney } from "../lib/money";
import type { Transaction, TransactionType } from "../types";

const PAGE_SIZE = 100;

const TYPES: { value: TransactionType | ""; label: string }[] = [
  { value: "", label: "All" },
  { value: "expense", label: "Spent" },
  { value: "income", label: "Came in" },
];

const signed = (t: Transaction) => (t.type === "income" ? t.amount : -t.amount);

export function Activity({
  initialFilter,
  bankSms,
  onEdit,
}: {
  initialFilter: ActivityFilter | null;
  bankSms: BankSms;
  onEdit: (transaction: Transaction) => void;
}) {
  const { transactions } = useTransactions();
  const { isCounted } = usePeople();
  const [search, setSearch] = useState("");
  const [type, setType] = useState<TransactionType | "">("");
  const [selectedCategory, setCategory] = useState(
    initialFilter?.category ?? "",
  );
  const [selectedBank, setBank] = useState(initialFilter?.bank ?? "");
  const [dateFrom, setDateFrom] = useState(initialFilter?.dateFrom ?? "");
  const [dateTo, setDateTo] = useState(initialFilter?.dateTo ?? "");
  const [bankOpen, setBankOpen] = useState(transactions.length === 0);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [exportMessage, setExportMessage] = useState<{
    text: string;
    error: boolean;
  } | null>(null);

  const categories = useMemo(() => getCategories(transactions), [transactions]);
  // Ignore a selected category once its last transaction is gone.
  const category =
    categories.find(
      (item) => categoryKey(item) === categoryKey(selectedCategory),
    ) ?? "";

  const banks = useMemo(() => getBanks(transactions), [transactions]);
  const bank =
    [...banks, NO_BANK].includes(selectedBank) && banks.length > 0
      ? selectedBank
      : "";

  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return transactions
      .filter((t) => {
        const text = [
          t.note ?? "",
          t.category,
          t.bank ?? "",
          t.type,
          t.date,
          t.amount,
        ]
          .join(" ")
          .toLocaleLowerCase();
        return (
          (!query || text.includes(query)) &&
          (!type || t.type === type) &&
          (!category || categoryKey(t.category) === categoryKey(category)) &&
          (!bank || isFromBank(t, bank)) &&
          (!dateFrom || t.date >= dateFrom) &&
          (!dateTo || t.date <= dateTo)
        );
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [bank, category, dateFrom, dateTo, search, transactions, type]);

  const days = useMemo(() => {
    const groups = new Map<string, Transaction[]>();
    filtered.slice(0, limit).forEach((t) => {
      groups.set(t.date, [...(groups.get(t.date) ?? []), t]);
    });
    return [...groups];
  }, [filtered, limit]);

  /** Shown while the filters are folded away. */
  const chosen = [
    category,
    bank && bankLabel(bank),
    dateFrom && dateTo
      ? `${formatDate(dateFrom)} to ${formatDate(dateTo)}`
      : dateFrom
        ? `From ${formatDate(dateFrom)}`
        : dateTo && `Until ${formatDate(dateTo)}`,
  ].filter(Boolean);
  const hasFilters = Boolean(
    search || type || category || bank || dateFrom || dateTo,
  );

  const clearFilters = () => {
    setSearch("");
    setType("");
    setCategory("");
    setBank("");
    setDateFrom("");
    setDateTo("");
  };

  const exportCsv = async () => {
    try {
      const saved = await downloadFile(
        "finance-tracker-transactions.csv",
        createCsv(filtered),
        "text/csv;charset=utf-8",
      );
      if (saved) setExportMessage({ text: "CSV is ready.", error: false });
    } catch (error) {
      console.error("Failed to export transactions to CSV.", error);
      setExportMessage({
        text: "Could not download the CSV. Please try again.",
        error: true,
      });
    }
  };

  return (
    <div className="px-5 py-6 sm:px-8 lg:px-0 lg:py-4">
      {initialFilter && (
        <button
          type="button"
          onClick={() => window.history.back()}
          className="-ml-2 flex min-h-11 items-center gap-1 rounded-xl pr-2 font-medium text-brand hover:bg-sunk"
        >
          <ChevronLeft size={20} aria-hidden="true" />
          Back
        </button>
      )}
      <h1 className="mb-5 text-3xl font-semibold">Activity</h1>

      <UnreadBankSms bankSms={bankSms} />

      {bankSms.available ? (
        !bankSms.on && (
          <a
            href="#settings"
            className="mb-6 flex min-h-14 items-center gap-3 rounded-2xl bg-brand-soft px-4 py-2 font-medium"
          >
            <MessageSquareText
              size={22}
              strokeWidth={1.75}
              aria-hidden="true"
              className="shrink-0 text-brand"
            />
            Add bank messages automatically
            <ChevronRight
              size={20}
              aria-hidden="true"
              className="ml-auto shrink-0 text-brand"
            />
          </a>
        )
      ) : (
        <details
          className="mb-6 rounded-2xl bg-brand-soft"
          open={bankOpen}
          onToggle={(event) => setBankOpen(event.currentTarget.open)}
        >
          <summary className="flex min-h-14 list-none items-center gap-3 rounded-2xl px-4 font-medium [&::-webkit-details-marker]:hidden">
            <MessageSquareText
              size={22}
              strokeWidth={1.75}
              aria-hidden="true"
              className="text-brand"
            />
            Add from bank messages
          </summary>
          <div className="px-4 pb-4">
            <BankMessages />
          </div>
        </details>
      )}

      {transactions.length === 0 ? (
        <p className="py-6 text-muted">
          Nothing here yet. What you add will show up by day.
        </p>
      ) : (
        <>
          <div className="space-y-3">
            <div className="flex flex-wrap gap-3">
              <div className="relative min-w-0 flex-1 basis-60">
                <Search
                  size={18}
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-faint"
                />
                <input
                  type="search"
                  aria-label="Search transactions"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Shop, category or amount"
                  className="field pl-10!"
                />
              </div>
              <div
                role="group"
                aria-label="Type"
                className="flex flex-1 basis-60 rounded-xl bg-sunk p-1 sm:flex-none"
              >
                {TYPES.map(({ value, label }) => (
                  <button
                    key={label}
                    type="button"
                    aria-pressed={type === value}
                    onClick={() => setType(value)}
                    className="min-h-11 flex-1 rounded-lg px-4 text-sm whitespace-nowrap text-muted aria-pressed:bg-surface aria-pressed:font-medium aria-pressed:text-ink aria-pressed:shadow-sm"
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <details
              open={filtersOpen}
              onToggle={(event) => setFiltersOpen(event.currentTarget.open)}
            >
              <summary className="w-fit py-3 text-sm font-medium text-brand">
                {banks.length > 0
                  ? "Category, bank and dates"
                  : "Category and dates"}
                {!filtersOpen && chosen.length > 0 && (
                  <bdi className="block pl-4 font-normal text-ink">
                    {chosen.join(" · ")}
                  </bdi>
                )}
              </summary>
              <div className="grid grid-cols-1 gap-3 pt-1 pb-2 sm:grid-cols-2 lg:grid-cols-4">
                <label className="field-label">
                  Category
                  <select
                    value={category}
                    onChange={(event) => setCategory(event.target.value)}
                    className="field"
                  >
                    <option value="">All categories</option>
                    {categories.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </label>
                {banks.length > 0 && (
                  <label className="field-label">
                    Bank
                    <select
                      value={bank}
                      onChange={(event) => setBank(event.target.value)}
                      className="field"
                    >
                      <option value="">All banks</option>
                      {[...banks, NO_BANK].map((item) => (
                        <option key={item} value={item}>
                          {bankLabel(item)}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <label className="field-label">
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
                    className="field"
                  />
                </label>
                <label className="field-label">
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
                    className="field"
                  />
                </label>
              </div>
            </details>
          </div>

          <div className="flex min-h-11 flex-wrap items-center gap-x-3 text-sm text-muted">
            <p>
              {filtered.length} of {transactions.length} shown · Net{" "}
              {formatMoney(sumMoney(filtered.filter(isCounted).map(signed)))}
            </p>
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="min-h-11 font-medium text-brand"
              >
                Clear filters
              </button>
            )}
            {filtered.length > 0 && (
              <button
                type="button"
                onClick={exportCsv}
                className="ml-auto flex min-h-11 items-center gap-1.5 font-medium text-brand"
              >
                <Download size={16} aria-hidden="true" />
                Export CSV
              </button>
            )}
          </div>

          {exportMessage && (
            <p
              role={exportMessage.error ? "alert" : "status"}
              className={`mb-4 text-sm ${exportMessage.error ? "text-expense-ink" : "text-muted"}`}
            >
              {exportMessage.text}
            </p>
          )}
          {filtered.length === 0 && (
            <p className="py-6 text-muted">
              No transactions match these filters.
            </p>
          )}
          {days.map(([date, items]) => (
            <section key={date} className="mt-5">
              <h2 className="border-b border-line pb-2 text-sm font-medium text-muted">
                {formatDay(date)}
              </h2>
              <ul className="pt-1">
                {items.map((transaction) => (
                  <TransactionRow
                    key={transaction.id}
                    transaction={transaction}
                    showBank={banks.length > 0}
                    onEdit={onEdit}
                  />
                ))}
              </ul>
            </section>
          ))}
          {filtered.length > limit && (
            <button
              type="button"
              onClick={() => setLimit(limit + PAGE_SIZE)}
              className="btn btn-quiet mt-6 w-full"
            >
              Show more
            </button>
          )}
        </>
      )}
    </div>
  );
}
