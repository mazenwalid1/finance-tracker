import { AppVersion } from "../components/AppVersion";
import { DataBackup } from "../components/DataBackup";
import { Section } from "../components/Section";
import { ThemeSelect } from "../components/ThemeSelect";
import { BankMessages } from "../features/bank-messages/BankMessages";
import { BankSmsSettings } from "../features/bank-messages/BankSmsSettings";
import { useTransactions } from "../context/transactions-context";
import { useBudgets } from "../features/budgets/budgets-context";
import { MonthStartSelect } from "../features/month-start/MonthStartSelect";
import { usePeople } from "../features/people/people-context";
import type { BankSms } from "../features/bank-messages/useBankSms";

export function SettingsView({
  bankSms,
  onMonthStart,
  onDeleteAll,
}: {
  bankSms: BankSms;
  onMonthStart: (day: number) => void;
  onDeleteAll: () => void;
}) {
  const { transactions } = useTransactions();
  const { budgets } = useBudgets();
  const { saved: people } = usePeople();
  const empty =
    transactions.length + budgets.length + people.length === 0 && !bankSms.on;

  return (
    <div className="max-w-2xl space-y-10 px-5 py-6 sm:px-8 lg:px-0 lg:py-4">
      <h1 className="mb-6 text-3xl font-semibold">Settings</h1>
      {bankSms.available && (
        <Section title="Bank messages">
          <BankSmsSettings bankSms={bankSms} />
          <details className="mt-3">
            <summary className="w-fit py-3 text-sm font-medium text-brand">
              Paste a message instead
            </summary>
            <BankMessages />
          </details>
        </Section>
      )}
      <Section title="Month">
        <MonthStartSelect onChange={onMonthStart} />
      </Section>
      <Section title="Theme">
        <ThemeSelect />
      </Section>
      <Section title="Backup">
        <DataBackup onMonthStart={onMonthStart} />
      </Section>
      <Section title="Delete all data">
        <p className="text-muted">
          {empty
            ? "There is nothing to delete."
            : "Start again with an empty app. Backup files you saved are kept."}
        </p>
        <button
          type="button"
          onClick={onDeleteAll}
          disabled={empty}
          className="btn btn-quiet mt-4 text-danger!"
        >
          Delete all data
        </button>
      </Section>
      {bankSms.available && (
        <Section title="App version">
          <AppVersion />
        </Section>
      )}
    </div>
  );
}
