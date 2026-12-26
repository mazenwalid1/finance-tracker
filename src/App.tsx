import { useCallback, useEffect, useState } from "react";
import { Nav } from "./components/Nav";
import { StorageAlert } from "./components/StorageAlert";
import { TransactionModal } from "./components/TransactionModal";
import { UndoToast } from "./components/UndoToast";
import { useTransactions } from "./context/transactions-context";
import { getMonthKey } from "./features/analytics/utils/financeCalculations";
import {
  useBankSms,
  type BankSmsChange,
} from "./features/bank-messages/useBankSms";
import { Budgets } from "./features/budgets/Budgets";
import { useAndroid } from "./hooks/useAndroid";
import { useView } from "./hooks/useView";
import type { Transaction } from "./types";
import { Activity, type ActivityFilter } from "./views/Activity";
import { Home } from "./views/Home";
import { SettingsView } from "./views/SettingsView";

export default function App() {
  const {
    remove,
    restore,
    storageError,
    canResetStorage,
    clearUnreadableStorage,
  } = useTransactions();
  const view = useView();
  const [month, setMonth] = useState(() => getMonthKey(new Date()));
  /** The dialog is closed, adding ("new"), or editing a transaction. */
  const [dialog, setDialog] = useState<Transaction | "new" | null>(null);
  const [deleted, setDeleted] = useState<Transaction | null>(null);
  const [imported, setImported] = useState<BankSmsChange | null>(null);
  const [filter, setFilter] = useState<ActivityFilter | null>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    // A filter from Home only applies to the visit it started.
    return () => {
      if (view === "activity") setFilter(null);
    };
  }, [view]);

  useAndroid({
    // Home starts with the dark hero, right under the status bar.
    darkTop: view === "home",
    onBack: dialog ? () => setDialog(null) : null,
  });

  const bankSms = useBankSms((change) => {
    setDeleted(null);
    setImported(change);
  });

  const closeToast = useCallback(() => setDeleted(null), []);
  const closeImported = useCallback(() => setImported(null), []);

  return (
    <>
      <main
        className={`mx-auto min-h-screen pb-28 lg:ml-56 lg:px-10 lg:pt-8 lg:pb-12 ${view === "home" ? "" : "max-w-5xl pt-[env(safe-area-inset-top)] lg:max-w-none"}`}
      >
        <div className="lg:mx-auto lg:max-w-5xl">
          {storageError && (
            <div className="p-4 lg:px-0">
              <StorageAlert
                message={storageError}
                onReset={canResetStorage ? clearUnreadableStorage : undefined}
              />
            </div>
          )}

          {view === "home" && (
            <Home
              month={month}
              onMonthChange={setMonth}
              onAdd={() => setDialog("new")}
              onEdit={setDialog}
              onCategory={(category) => {
                setFilter({
                  category,
                  dateFrom: `${month}-01`,
                  dateTo: `${month}-31`,
                });
                location.hash = "activity";
              }}
            />
          )}
          {view === "activity" && (
            <Activity
              initialFilter={filter}
              bankSms={bankSms}
              onEdit={setDialog}
            />
          )}
          {view === "budgets" && (
            <Budgets month={month} onMonthChange={setMonth} />
          )}
          {view === "settings" && <SettingsView bankSms={bankSms} />}
        </div>
      </main>

      <Nav view={view} onAdd={() => setDialog("new")} />

      {dialog && (
        <TransactionModal
          transaction={dialog === "new" ? undefined : dialog}
          onDelete={(transaction) => {
            remove(transaction.id);
            setImported(null);
            setDeleted(transaction);
            setDialog(null);
          }}
          onClose={() => setDialog(null)}
        />
      )}
      {imported && (
        <UndoToast
          key={(imported.added[0] ?? imported.removed[0]).id}
          message={[
            imported.added.length > 0 &&
              `Added ${imported.added.length} from bank messages`,
            imported.removed.length > 0 &&
              `Removed ${imported.removed.length} cancelled`,
          ]
            .filter(Boolean)
            .join(". ")}
          onUndo={() => {
            remove(...imported.added.map(({ id }) => id));
            restore(imported.removed);
            setImported(null);
          }}
          onClose={closeImported}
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
    </>
  );
}
