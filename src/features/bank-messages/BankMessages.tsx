import { X } from "lucide-react";
import { useState } from "react";
import { getSampleMessages } from "../../demo/demoData";
import { isDemo } from "../../demo/isDemo";
import { useTransactions } from "../../context/transactions-context";
import { getMissingTransactions } from "../../lib/backup";
import { getCategories, matchCategory } from "../../lib/categories";
import { formatDate, formatMoney } from "../../lib/format";
import { parseBankMessages, type BankTransaction } from "./parseBankMessages";
import { suggestCategory } from "./suggestCategory";

type Review = BankTransaction & { category: string };

const count = (n: number, noun: string) => `${n} ${noun}${n === 1 ? "" : "s"}`;

export function BankMessages() {
  const { transactions, restore, remove } = useTransactions();
  const [text, setText] = useState("");
  const [review, setReview] = useState<Review[]>([]);
  const [unread, setUnread] = useState<string[]>([]);
  const [message, setMessage] = useState("");

  const categories = getCategories(transactions);

  const read = () => {
    const result = parseBankMessages(text);
    const items = result.found.map((item) => ({
      ...item,
      category: matchCategory(categories, suggestCategory(item, transactions)),
    }));
    const missing = getMissingTransactions(transactions, items) as Review[];
    const known = items.length - missing.length;
    const cancelled = transactions.filter(({ id }) =>
      result.cancelled.includes(id),
    );
    if (cancelled.length > 0) remove(...cancelled.map(({ id }) => id));

    setReview(missing);
    setUnread(result.unread);
    setMessage(
      cancelled.length > 0
        ? `Removed ${count(cancelled.length, "cancelled transfer")}. Found ${count(missing.length, "new transaction")}.`
        : items.length === 0
        ? "No transactions found. One-time codes and offers are ignored."
        : known > 0
          ? `Found ${count(missing.length, "new transaction")}. ${known} already added.`
          : `Found ${count(missing.length, "new transaction")}.`,
    );
  };

  const save = () => {
    restore(
      review.map((item) => ({
        ...item,
        category: matchCategory(categories, item.category.trim() || "Other"),
      })),
    );
    setMessage(`Added ${count(review.length, "transaction")}.`);
    setReview([]);
    setText("");
  };

  return (
    <div>
      <p className="text-sm text-muted">
        Paste one or more Banque Misr, Al Ahly, Arab Bank or CIB messages. They are read on this
        device and are not sent anywhere.
      </p>
      <textarea
        aria-label="Bank messages"
        dir="auto"
        rows={4}
        value={text}
        onChange={(event) => setText(event.target.value)}
        className="field mt-3 py-3"
      />
      <div className="mt-2 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={read}
          disabled={!text.trim()}
          className="btn btn-primary"
        >
          Read messages
        </button>
        {isDemo && (
          <button
            type="button"
            onClick={() => setText(getSampleMessages(new Date()))}
            className="btn btn-quiet"
          >
            Try a sample message
          </button>
        )}
      </div>

      {message && (
        <p role="status" className="mt-3 text-sm text-muted">
          {message}
        </p>
      )}

      {unread.length > 0 && (
        <div className="mt-3 rounded-lg bg-expense-soft p-3 text-sm text-expense-ink">
          <p>
            {unread.length === 1
              ? "This line mentions money but could not be read. Add it by hand if needed:"
              : "These lines mention money but could not be read. Add them by hand if needed:"}
          </p>
          <ul className="mt-2 space-y-1">
            {unread.map((line, index) => (
              <li key={index} dir="auto" className="break-words">
                {line}
              </li>
            ))}
          </ul>
        </div>
      )}

      {review.length > 0 && (
        <>
          <ul className="mt-4 divide-y divide-line-strong/40">
            {review.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-center gap-3 py-3"
              >
                <div className="min-w-0 flex-1 basis-40">
                  <p dir="auto" className="truncate text-left font-medium">
                    {item.note}
                  </p>
                  <p className="text-sm text-muted">{formatDate(item.date)} · {item.bank}</p>
                </div>
                <span
                  className={`font-medium ${item.type === "income" ? "text-income-ink" : ""}`}
                >
                  {item.type === "income" ? "+" : "-"}
                  {formatMoney(item.amount)}
                </span>
                <input
                  aria-label={`Category for ${item.note}`}
                  list="bank-category-suggestions"
                  autoComplete="off"
                  value={item.category}
                  onChange={(event) =>
                    setReview((prev) =>
                      prev.map((other) =>
                        other.id === item.id
                          ? { ...other, category: event.target.value }
                          : other,
                      ),
                    )
                  }
                  className="field w-40!"
                />
                <button
                  type="button"
                  aria-label={`Skip ${item.note}`}
                  onClick={() =>
                    setReview((prev) =>
                      prev.filter((other) => other.id !== item.id),
                    )
                  }
                  className="flex size-11 items-center justify-center rounded-xl text-muted hover:bg-surface"
                >
                  <X size={18} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
          <datalist id="bank-category-suggestions">
            {categories.map((item) => (
              <option key={item} value={item} />
            ))}
          </datalist>
          <button
            type="button"
            onClick={save}
            className="btn btn-primary mt-2"
          >
            Add {count(review.length, "transaction")}
          </button>
        </>
      )}
    </div>
  );
}
