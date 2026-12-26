import { useState } from "react";
import { getMonthRange, shiftMonth } from "../../lib/months";
import { useMonthStart } from "../month-start/month-start-context";
import type { BankSms } from "./useBankSms";

const STARTS = [
  { value: "month", label: "This month" },
  { value: "quarter", label: "Last 3 months" },
  { value: "all", label: "All messages" },
  { value: "now", label: "New messages only" },
];

const getStart = (value: string, currentMonth: string, startDay: number) => {
  if (value === "all") return 0;
  if (value === "now") return Date.now();
  const month = shiftMonth(currentMonth, value === "quarter" ? -2 : 0);
  const { from } = getMonthRange(month, startDay);
  return new Date(`${from}T00:00:00`).getTime();
};

export function BankSmsSettings({ bankSms }: { bankSms: BankSms }) {
  const { on, problem, foundBank, turnOn, turnOff, openSettings } = bankSms;
  const { startDay, currentMonth } = useMonthStart();
  const [start, setStart] = useState("month");

  return (
    <div>
      <p className="text-muted">
        {on
          ? "On. New Banque Misr, Al Ahly, Arab Bank and CIB messages are added each time you open the app."
          : "Add Banque Misr, Al Ahly, Arab Bank and CIB purchases, withdrawals and transfers by themselves each time you open the app. Messages are read on this phone and never sent anywhere."}
      </p>

      {problem && (
        <div
          role="alert"
          className="mt-3 rounded-xl bg-expense-soft p-3 text-sm text-expense-ink"
        >
          {problem === "permission" ? (
            <>
              <p className="font-medium">
                Your phone has not allowed the app to read SMS.
              </p>
              <ol className="mt-2 list-decimal space-y-1 pl-5">
                <li>Tap "Open app settings" below.</li>
                <li>Open Permissions, then SMS, and choose Allow.</li>
                <li>Come back here.</li>
              </ol>
              <p className="mt-2">
                If SMS is locked, tap the menu in the top corner of the app's
                settings and choose "Allow restricted settings" first.
              </p>
            </>
          ) : (
            <p>
              Your messages could not be read. Close the app and open it again.
            </p>
          )}
          <button
            type="button"
            onClick={openSettings}
            className="btn btn-quiet mt-3"
          >
            Open app settings
          </button>
        </div>
      )}

      {on && !problem && !foundBank && (
        <p className="mt-3 text-sm text-muted">
          No Banque Misr, Al Ahly, Arab Bank or CIB messages found yet. If you have some, open the app's
          settings and look for "Service SMS" under Other permissions. Xiaomi
          and POCO phones can hide company messages until it is allowed.{" "}
          <button
            type="button"
            onClick={openSettings}
            className="min-h-11 font-medium text-brand"
          >
            Open app settings
          </button>
        </p>
      )}

      {on ? (
        <button type="button" onClick={turnOff} className="btn btn-quiet mt-4">
          Turn off
        </button>
      ) : (
        <div className="mt-4 flex flex-wrap items-end gap-3">
          <label className="field-label min-w-0 flex-1 basis-48">
            Start with
            <select
              value={start}
              onChange={(event) => setStart(event.target.value)}
              className="field"
            >
              {STARTS.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={() => void turnOn(getStart(start, currentMonth, startDay))}
            className="btn btn-primary"
          >
            Turn on
          </button>
        </div>
      )}
    </div>
  );
}
