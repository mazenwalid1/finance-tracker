import { useState } from "react";
import { useBackup } from "../hooks/useBackup";
import { toLocalIsoDate } from "../lib/dates";
import { formatDate } from "../lib/format";

export function BackupReminder() {
  const { savedAt, isDue, save, remindLater } = useBackup();
  const [openedAt] = useState(() => Date.now());
  const [failed, setFailed] = useState(false);
  if (!isDue(openedAt)) return null;

  return (
    <section className="rounded-2xl bg-brand-soft p-4">
      <h2 className="font-medium">Save a backup</h2>
      <p className="mt-1 text-sm text-muted">
        {savedAt === null
          ? "Your transactions are only on this device. A backup lets you get them back if you lose it."
          : `Your last backup was on ${formatDate(toLocalIsoDate(new Date(savedAt)))}. Newer transactions are only on this device.`}
      </p>
      {failed && (
        <p role="alert" className="mt-2 text-sm text-expense-ink">
          Could not create the backup. Please try again.
        </p>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            setFailed(false);
            save().catch((error) => {
              console.error("Failed to create a backup.", error);
              setFailed(true);
            });
          }}
          className="btn btn-primary"
        >
          Save backup
        </button>
        <button type="button" onClick={remindLater} className="btn btn-quiet">
          Later
        </button>
      </div>
    </section>
  );
}
