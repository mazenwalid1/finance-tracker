import { AppVersion } from "../components/AppVersion";
import { DataBackup } from "../components/DataBackup";
import { Section } from "../components/Section";
import { ThemeSelect } from "../components/ThemeSelect";
import { BankMessages } from "../features/bank-messages/BankMessages";
import { BankSmsSettings } from "../features/bank-messages/BankSmsSettings";
import type { BankSms } from "../features/bank-messages/useBankSms";

export function SettingsView({ bankSms }: { bankSms: BankSms }) {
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
      <Section title="Theme">
        <ThemeSelect />
      </Section>
      <Section title="Backup">
        <DataBackup />
      </Section>
      {bankSms.available && (
        <Section title="App version">
          <AppVersion />
        </Section>
      )}
    </div>
  );
}
