import { App } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";
import { useEffect, useRef, useState } from "react";
import { useTransactions } from "../../context/transactions-context";
import { useLocalStorage } from "../../hooks/useLocalStorage";
import type { Transaction } from "../../types";
import { BankSmsPlugin } from "./bankSmsPlugin";
import { readBankSms, type Sms } from "./readBankSms";

type Settings = {
  on: boolean;
  /** When the newest message already checked was received. */
  since: number;
  senders: string[];
  unread: Sms[];
};

const OFF: Settings = { on: false, since: 0, senders: [], unread: [] };

const isSettings = (value: unknown): value is Settings => {
  const settings = value as Settings | null;
  return (
    typeof settings === "object" &&
    settings !== null &&
    typeof settings.on === "boolean" &&
    typeof settings.since === "number" &&
    Array.isArray(settings.senders) &&
    settings.senders.every((sender) => typeof sender === "string") &&
    Array.isArray(settings.unread) &&
    settings.unread.every(
      (sms) => typeof sms?.text === "string" && typeof sms.date === "number",
    )
  );
};

export type BankSmsChange = { added: Transaction[]; removed: Transaction[] };

export type BankSms = ReturnType<typeof useBankSms>;

/** Adds transactions from bank SMS each time the app opens. */
export function useBankSms(onChange: (change: BankSmsChange) => void) {
  const available = Capacitor.isNativePlatform();
  const { transactions, restore, remove, storageError } = useTransactions();
  const { value: settings, setValue: setSettings } = useLocalStorage(
    "bank-sms",
    OFF,
    isSettings,
  );
  const [problem, setProblem] = useState<"permission" | "read" | null>(null);
  const busy = useRef(false);

  const check = async ({ on, since, senders, unread }: Settings) => {
    // Without working storage, checked messages would be lost.
    if (!available || !on || busy.current || storageError) return;
    busy.current = true;
    try {
      const { sms } = await BankSmsPlugin.checkPermissions();
      if (sms !== "granted") {
        setProblem("permission");
        return;
      }
      const { messages: received } = await BankSmsPlugin.getMessages({ since });
      // An app update may be able to read messages that waited until now.
      const messages = [...unread, ...received];
      setProblem(null);
      if (messages.length === 0) return;

      const result = readBankSms(
        messages,
        latest.current.transactions,
        senders,
      );
      const { added, removed } = result;
      if (added.length > 0) latest.current.restore(added);
      if (removed.length > 0) {
        latest.current.remove(...removed.map(({ id }) => id));
      }
      if (added.length + removed.length > 0) {
        latest.current.onChange({ added, removed });
      }
      setSettings((prev) => ({
        ...prev,
        since: received.at(-1)?.date ?? prev.since,
        senders: result.senders,
        unread: result.unread,
      }));
    } catch (error) {
      console.error("Failed to read bank messages.", error);
      setProblem("read");
    } finally {
      busy.current = false;
    }
  };

  const latest = useRef({
    transactions,
    restore,
    remove,
    onChange,
    check,
    settings,
  });
  useEffect(() => {
    latest.current = {
      transactions,
      restore,
      remove,
      onChange,
      check,
      settings,
    };
  });

  useEffect(() => {
    if (!available) return;
    const checkNow = () => void latest.current.check(latest.current.settings);
    checkNow();
    const listener = App.addListener("resume", checkNow);
    return () => void listener.then((handle) => handle.remove());
  }, [available]);

  return {
    available,
    on: settings.on,
    problem,
    unread: settings.unread,
    foundBank: settings.senders.length > 0,
    /** Asks for permission, then reads messages received after `since`. */
    turnOn: async (since: number) => {
      const { sms } = await BankSmsPlugin.requestPermissions();
      if (sms !== "granted") {
        setProblem("permission");
        return;
      }
      const next = { ...settings, on: true, since, unread: [] };
      setSettings(next);
      await check(next);
    },
    turnOff: () => {
      setProblem(null);
      setSettings((prev) => ({ ...prev, on: false, unread: [] }));
    },
    dismiss: (sms: Sms) =>
      setSettings((prev) => ({
        ...prev,
        unread: prev.unread.filter(
          (item) => item.date !== sms.date || item.text !== sms.text,
        ),
      })),
    openSettings: () => void BankSmsPlugin.openSettings(),
  };
}
