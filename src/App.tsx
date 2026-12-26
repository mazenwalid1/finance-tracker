import { useCallback, useRef, useState } from "react";
import { Nav } from "./components/Nav";
import { StorageAlert } from "./components/StorageAlert";
import { TransactionModal } from "./components/TransactionModal";
import { Toast } from "./components/Toast";
import { useTransactions } from "./context/transactions-context";
import { DeleteAllSheet } from "./components/DeleteAllSheet";
import { DemoNotice } from "./demo/DemoNotice";
import { isDemo } from "./demo/isDemo";
import { getSameShop } from "./features/bank-messages/suggestCategory";
import { useBankSms } from "./features/bank-messages/useBankSms";
import { Budgets } from "./features/budgets/Budgets";
import { BudgetSheet } from "./features/budgets/BudgetSheet";
import { useMonthStart } from "./features/month-start/month-start-context";
import { PersonSheet } from "./features/people/PersonSheet";
import { usePeople } from "./features/people/people-context";
import { useBudgets } from "./features/budgets/budgets-context";
import { useAndroid } from "./hooks/useAndroid";
import { useTopBar } from "./hooks/useTopBar";
import { useRoute } from "./hooks/useRoute";
import { toLocalIsoDate } from "./lib/dates";
import { getMonthOf, getMonthRange } from "./lib/months";
import { deleteOldCopy } from "./lib/storage";
import type { Budget, Transaction } from "./types";
import { Activity } from "./views/Activity";
import { Home } from "./views/Home";
import { SettingsView } from "./views/SettingsView";
import { Trends } from "./views/Trends";

type ToastState = {
  id: string;
  message: string;
  action: string;
  stays?: boolean;
  onAction: () => void;
};

export default function App() {
  const {
    transactions,
    update,
    remove,
    clear,
    restore,
    storageError,
    canResetStorage,
    clearUnreadableStorage,
  } = useTransactions();
  const {
    findByName,
    saved: people,
    clear: clearPeople,
    restore: restorePeople,
  } = usePeople();
  const {
    budgets,
    remove: removeBudget,
    clear: clearBudgets,
    restore: restoreBudgets,
  } = useBudgets();
  const hero = useRef<HTMLElement>(null);
  /** The dialog is closed, adding ("new"), or editing a transaction. */
  const [dialog, setDialog] = useState<Transaction | "new" | null>(null);
  const [budgetDialog, setBudgetDialog] = useState<Budget | "new" | null>(
    null,
  );
  /** One of the names of the open person. Their id can change. */
  const [personName, setPersonName] = useState<string | null>(null);
  const person = personName === null ? undefined : findByName(personName);
  const [deletingAll, setDeletingAll] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const closeDialog = dialog
    ? () => setDialog(null)
    : budgetDialog
      ? () => setBudgetDialog(null)
      : person
        ? () => setPersonName(null)
        : deletingAll
          ? () => setDeletingAll(false)
          : null;
  const { startDay, setStartDay, currentMonth } = useMonthStart();
  const {
    key,
    view,
    month,
    filter,
    setMonth,
    replaceMonth,
    openActivity,
  } = useRoute(closeDialog, currentMonth);
  const topBar = useTopBar(hero, view === "home");

  useAndroid({
    darkTop: topBar !== "page",
    onBack: closeDialog,
  });

  const closeToast = useCallback(() => setToast(null), []);
  const showToast = (
    message: string,
    action: string,
    onAction: () => void,
    stays = false,
  ) =>
    setToast({
      id: crypto.randomUUID(),
      message,
      action,
      stays,
      onAction: () => {
        setToast(null);
        onAction();
      },
    });

  const bankSms = useBankSms(({ added, removed }) => {
    const message = [
      added.length > 0 && `Added ${added.length} from bank messages`,
      removed.length > 0 && `Removed ${removed.length} cancelled`,
    ]
      .filter(Boolean)
      .join(". ");
    showToast(message, "Undo", () => {
      remove(...added.map(({ id }) => id));
      restore(removed);
    });
  });

  const deleteAll = () => {
    const undoBankSms = bankSms.reset();
    clear();
    clearBudgets();
    clearPeople();
    deleteOldCopy();
    setDeletingAll(false);
    showToast(
      "Deleted all data",
      "Undo",
      () => {
        restore(transactions);
        restoreBudgets(budgets);
        restorePeople(people);
        undoBankSms();
      },
      true,
    );
  };

  const offerSameShop = (before: Transaction, { category }: Transaction) => {
    if (before.category === category) return;
    const others = getSameShop(transactions, before);
    if (others.length === 0) return;
    showToast(
      `Change ${others.length} more from ${before.note} to ${category}?`,
      "Change",
      () => {
        update(...others.map((item) => ({ ...item, category })));
        showToast(`Changed ${others.length} to ${category}`, "Undo", () =>
          update(...others),
        );
      },
    );
  };

  const openMonth = (category: string, bank?: string) => {
    const { from, to } = getMonthRange(month, startDay);
    openActivity({
      category,
      bank,
      dateFrom: from,
      dateTo: to,
    });
  };

  return (
    <>
      {/* Keeps scrolled text away from the phone's clock and battery. */}
      {topBar !== "clear" && (
        <div
          aria-hidden="true"
          className={`fixed inset-x-0 top-0 z-10 h-[env(safe-area-inset-top)] ${topBar === "hero" ? "bg-hero" : "bg-page"}`}
        />
      )}
      <main
        className={`mx-auto min-h-screen pb-28 lg:ml-56 lg:px-10 lg:pt-8 lg:pb-12 ${view === "home" ? "" : "max-w-5xl pt-[env(safe-area-inset-top)] lg:max-w-none"}`}
      >
        <div className="lg:mx-auto lg:max-w-5xl">
          {isDemo && <DemoNotice />}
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
              heroRef={hero}
              bankSms={bankSms}
              month={month}
              onMonthChange={setMonth}
              onAdd={() => setDialog("new")}
              onEdit={setDialog}
              onCategory={(category) => openMonth(category)}
              onBank={(bank) => openMonth("", bank)}
              onPerson={setPersonName}
            />
          )}
          {view === "activity" && (
            <Activity
              key={key}
              initialFilter={filter}
              bankSms={bankSms}
              onEdit={setDialog}
            />
          )}
          {view === "budgets" && (
            <Budgets
              month={month}
              onMonthChange={setMonth}
              onAdd={() => setBudgetDialog("new")}
              onEdit={setBudgetDialog}
            />
          )}
          {view === "trends" && (
            <Trends
              month={month}
              onMonthChange={setMonth}
              onCategory={(category) => openMonth(category)}
            />
          )}
          {view === "settings" && (
            <SettingsView
              bankSms={bankSms}
              onMonthStart={(day) => {
                setStartDay(day);
                replaceMonth(getMonthOf(toLocalIsoDate(new Date()), day));
              }}
              onDeleteAll={() => setDeletingAll(true)}
            />
          )}
        </div>
      </main>

      <Nav view={view} onAdd={() => setDialog("new")} />

      {person && (
        <PersonSheet
          person={person}
          month={month}
          onEdit={setDialog}
          onClose={() => setPersonName(null)}
        />
      )}
      {budgetDialog && (
        <BudgetSheet
          budget={budgetDialog === "new" ? undefined : budgetDialog}
          onRemove={(budget) => {
            removeBudget(budget.category);
            showToast(`Removed ${budget.category} budget`, "Undo", () =>
              restoreBudgets([budget]),
            );
            setBudgetDialog(null);
          }}
          onClose={() => setBudgetDialog(null)}
        />
      )}
      {dialog && (
        <TransactionModal
          transaction={dialog === "new" ? undefined : dialog}
          onEdited={offerSameShop}
          onDelete={(transaction) => {
            remove(transaction.id);
            showToast(
              `Deleted ${transaction.note || transaction.category}`,
              "Undo",
              () => restore([transaction]),
            );
            setDialog(null);
          }}
          onClose={() => setDialog(null)}
        />
      )}
      {deletingAll && (
        <DeleteAllSheet
          bankSmsOn={bankSms.on}
          onDelete={deleteAll}
          onClose={() => setDeletingAll(false)}
        />
      )}
      {toast && (
        <Toast
          key={toast.id}
          message={toast.message}
          action={toast.action}
          stays={toast.stays}
          onAction={toast.onAction}
          onClose={closeToast}
        />
      )}
    </>
  );
}
