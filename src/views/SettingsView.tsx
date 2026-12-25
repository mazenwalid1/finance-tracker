import { DataBackup } from "../components/DataBackup";
import { Section } from "../components/Section";
import { ThemeSelect } from "../components/ThemeSelect";

export function SettingsView() {
  return (
    <div className="max-w-2xl space-y-10 px-5 py-6 sm:px-8 lg:px-0 lg:py-4">
      <h1 className="mb-6 text-3xl font-semibold">Settings</h1>
      <Section title="Theme">
        <ThemeSelect />
      </Section>
      <Section title="Backup">
        <DataBackup />
      </Section>
    </div>
  );
}
