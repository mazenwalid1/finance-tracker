import { useRef, useState, type ChangeEvent } from "react";
import { useTransactions } from "../context/transactions-context";
import { getMissingBudgets } from "../features/budgets/budgetCalculations";
import { useBudgets } from "../features/budgets/budgets-context";
import {
  createBackup,
  getMissingTransactions,
  parseBackup,
} from "../lib/backup";
import { downloadFile } from "../lib/download";

const button =
  "min-h-10 rounded-lg border border-[#CBD1CB] px-3 text-sm font-semibold text-[#0F6E8C] hover:bg-[#F5F6F3]";

const count = (n: number, noun: string) =>
  n === 0 ? "" : `${n} ${noun}${n === 1 ? "" : "s"}`;

export function DataBackup() {
  const { transactions, restore } = useTransactions();
  const { budgets, restore: restoreBudgets } = useBudgets();
  const fileInput = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<{
    text: string;
    error: boolean;
  } | null>(null);

  const download = () => {
    downloadFile(
      "finance-tracker-backup.json",
      createBackup({ transactions, budgets }),
      "application/json",
    );
    setMessage({ text: "Backup download started.", error: false });
  };

  const upload = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;

    try {
      const backup = parseBackup(await file.text());
      const restored = [
        count(
          getMissingTransactions(transactions, backup.transactions).length,
          "transaction",
        ),
        count(getMissingBudgets(budgets, backup.budgets).length, "budget"),
      ].filter(Boolean);
      restore(backup.transactions);
      restoreBudgets(backup.budgets);
      setMessage({
        text:
          restored.length === 0
            ? "Everything in this backup is already here."
            : `Restored ${restored.join(" and ")}.`,
        error: false,
      });
    } catch (error) {
      setMessage({
        text:
          error instanceof Error ? error.message : "Could not read this file.",
        error: true,
      });
    } finally {
      // Allows choosing the same file again.
      input.value = "";
    }
  };

  return (
    <section
      aria-labelledby="backup-heading"
      className="rounded-2xl border border-[#E3E6E1] bg-white p-5"
    >
      <h2 id="backup-heading" className="text-base font-semibold">
        Backup
      </h2>
      <p className="mt-1 text-sm text-[#55615B]">
        Your data lives only in this browser. Restoring adds what is missing and
        never removes anything.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={download} className={button}>
          Download backup
        </button>
        <button
          type="button"
          onClick={() => fileInput.current?.click()}
          className={button}
        >
          Restore backup
        </button>
        <input
          ref={fileInput}
          type="file"
          accept=".json,application/json"
          aria-label="Backup file"
          onChange={upload}
          className="hidden"
        />
      </div>
      {message && (
        <p
          role={message.error ? "alert" : "status"}
          className={`mt-3 text-sm ${message.error ? "text-[#9A4A06]" : "text-[#55615B]"}`}
        >
          {message.text}
        </p>
      )}
    </section>
  );
}
