import { useRef, useState, type ChangeEvent } from "react";
import { useTransactions } from "../context/transactions-context";
import { getMissingBudgets } from "../features/budgets/budgetCalculations";
import { useBudgets } from "../features/budgets/budgets-context";
import { getMissingPeople } from "../features/people/people";
import { useMonthStart } from "../features/month-start/month-start-context";
import { usePeople } from "../features/people/people-context";
import { useBackup } from "../hooks/useBackup";
import { getMissingTransactions, parseBackup } from "../lib/backup";
import { toLocalIsoDate } from "../lib/dates";
import { formatDate } from "../lib/format";

const count = (n: number, noun: string) =>
  n === 0 ? "" : `${n} ${noun}${n === 1 ? "" : "s"}`;

export function DataBackup({
  onMonthStart,
}: {
  onMonthStart: (day: number) => void;
}) {
  const { startDay } = useMonthStart();
  const { transactions, restore } = useTransactions();
  const { budgets, restore: restoreBudgets } = useBudgets();
  const { saved: people, restore: restorePeople } = usePeople();
  const { savedAt, save } = useBackup();
  const fileInput = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<{
    text: string;
    error: boolean;
  } | null>(null);

  const download = async () => {
    try {
      if (await save()) setMessage({ text: "Backup is ready.", error: false });
    } catch (error) {
      console.error("Failed to create a backup.", error);
      setMessage({
        text: "Could not create the backup. Please try again.",
        error: true,
      });
    }
  };

  const upload = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;

    try {
      const backup = parseBackup(await file.text());
      // Like the rest, it only fills in what was not set here.
      const newStart =
        startDay === 1 && (backup.monthStart ?? 1) > 1 && backup.monthStart;
      const restored = [
        count(
          getMissingTransactions(transactions, backup.transactions).length,
          "transaction",
        ),
        count(getMissingBudgets(budgets, backup.budgets).length, "budget"),
        getMissingPeople(people, backup.people).length > 0 &&
          "your choices for people",
        newStart && "the day your month starts",
      ].filter(Boolean);
      restore(backup.transactions);
      restoreBudgets(backup.budgets);
      restorePeople(backup.people);
      if (newStart) onMonthStart(newStart);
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
    <div>
      <p className="text-muted">
        Your data lives only on this device. Restoring adds what is missing and
        never removes anything.
      </p>
      <p className="mt-2 text-muted">
        {savedAt === null
          ? "No backup saved yet."
          : `Last backup: ${formatDate(toLocalIsoDate(new Date(savedAt)))}`}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={download} className="btn btn-quiet">
          Save backup
        </button>
        <button
          type="button"
          onClick={() => fileInput.current?.click()}
          className="btn btn-quiet"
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
          className={`mt-3 text-sm ${message.error ? "text-expense-ink" : "text-muted"}`}
        >
          {message.text}
        </p>
      )}
    </div>
  );
}
