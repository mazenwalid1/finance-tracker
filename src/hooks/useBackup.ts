import { useTransactions } from "../context/transactions-context";
import { usePeople } from "../features/people/people-context";
import { useMonthStart } from "../features/month-start/month-start-context";
import { useBudgets } from "../features/budgets/budgets-context";
import {
  createBackup,
  isBackupDue,
  isBackupStatus,
  NEVER_BACKED_UP,
  SNOOZE_DAYS,
} from "../lib/backup";
import { DAY_MS, toLocalIsoDate } from "../lib/dates";
import { downloadFile } from "../lib/download";
import { useStoredState } from "./useStoredState";

export function useBackup() {
  const { transactions } = useTransactions();
  const { budgets } = useBudgets();
  const { saved: people } = usePeople();
  const { startDay } = useMonthStart();
  const { value: status, setValue: setStatus } = useStoredState(
    "backup-status",
    NEVER_BACKED_UP,
    isBackupStatus,
  );

  return {
    /** Milliseconds, or null when no backup was saved on this device. */
    savedAt: status.savedAt,
    isDue: (now: number) => isBackupDue(status, transactions.length, now),
    /** False when the person cancels. */
    save: async () => {
      const now = new Date();
      const saved = await downloadFile(
        `finance-tracker-backup-${toLocalIsoDate(now)}.json`,
        createBackup(
          { transactions, budgets, people, monthStart: startDay },
          now,
        ),
        "application/json",
      );
      if (saved) setStatus({ savedAt: now.getTime(), snoozedUntil: 0 });
      return saved;
    },
    remindLater: () =>
      setStatus((prev) => ({
        ...prev,
        snoozedUntil: Date.now() + SNOOZE_DAYS * DAY_MS,
      })),
  };
}
