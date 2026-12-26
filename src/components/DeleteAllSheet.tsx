import { useState } from "react";
import { useTransactions } from "../context/transactions-context";
import { useBudgets } from "../features/budgets/budgets-context";
import { usePeople } from "../features/people/people-context";
import { useBackup } from "../hooks/useBackup";
import { Sheet } from "./Sheet";

const count = (n: number, noun: string) =>
  n > 0 && `${n} ${noun}${n === 1 ? "" : "s"}`;

/** Asks before everything is deleted. */
export function DeleteAllSheet({
  bankSmsOn,
  onDelete,
  onClose,
}: {
  bankSmsOn: boolean;
  onDelete: () => void;
  onClose: () => void;
}) {
  const { transactions } = useTransactions();
  const { budgets } = useBudgets();
  const { saved: people } = usePeople();
  const { save } = useBackup();
  const [backup, setBackup] = useState<"saved" | "failed" | null>(null);

  const items = [
    count(transactions.length, "transaction"),
    count(budgets.length, "budget"),
    people.length > 0 && "your choices for people",
  ].filter(Boolean);

  return (
    <Sheet title="Delete all data?" onClose={onClose}>
      <div className="space-y-3 text-muted">
        {items.length > 0 && (
          <>
            <p>This deletes from this device:</p>
            <ul className="list-disc space-y-1 pl-5 text-ink">
              {items.map((item) => (
                <li key={String(item)}>{item}</li>
              ))}
            </ul>
          </>
        )}
        {bankSmsOn && (
          <p>
            Bank messages will be turned off, so nothing is added again until
            you turn it on. The messages on your phone are not deleted.
          </p>
        )}
        <p>You can undo this until you close the app.</p>
      </div>

      {backup && (
        <p
          role={backup === "failed" ? "alert" : "status"}
          className={`text-sm ${backup === "failed" ? "text-expense-ink" : "text-muted"}`}
        >
          {backup === "failed"
            ? "Could not create the backup. Please try again."
            : "Backup is ready."}
        </p>
      )}

      <div className="flex flex-col gap-3">
        <button
          type="button"
          onClick={async () => {
            try {
              if (await save()) setBackup("saved");
            } catch (error) {
              console.error("Failed to create a backup.", error);
              setBackup("failed");
            }
          }}
          className="btn btn-quiet min-h-12"
        >
          Save a backup first
        </button>
        <button
          type="button"
          onClick={onDelete}
          className="btn btn-quiet min-h-12 text-danger!"
        >
          Delete everything
        </button>
        <button
          type="button"
          onClick={onClose}
          className="btn btn-primary min-h-12"
        >
          Keep my data
        </button>
      </div>
    </Sheet>
  );
}
