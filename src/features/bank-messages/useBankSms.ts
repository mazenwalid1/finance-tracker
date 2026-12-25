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

export type BankSms = ReturnType<typeof useBankSms>;

/** Adds transactions from bank SMS each time the app opens. */
export function useBankSms(onAdded: (added: Transaction[]) => void) {
  const available = Capacitor.isNativePlatform();
  const { transactions, restore, storageError } = useTransactions();
  const { value: settings, setValue: setSettings } = useLocalStorage(
    "bank-sms",
    OFF,
    isSettings,
  );
  const [problem, setProblem] = useState<"permission" | "read" | null>(null);
  const busy = useRef(false);

  const check = async ({ on, since }: { on: boolean; since: number }) => {
    // Without working storage, checked messages would be lost.
    if (!available || !on || busy.current || storageError) return;
    busy.current = true;
    try {
      const { sms } = await BankSmsPlugin.checkPermissions();
      if (sms !== "granted") {
        setProblem("permission");
        return;
      }
      const { messages } = await BankSmsPlugin.getMessages({ since });
      setProblem(null);
      if (messages.length === 0) return;

      const result = readBankSms(
        messages,
        latest.current.transactions,
        settings.senders,
      );
      if (result.added.length > 0) {
        latest.current.restore(result.added);
        latest.current.onAdded(result.added);
      }
      setSettings((prev) => ({
        ...prev,
        since: messages.at(-1)!.date,
        senders: result.senders,
        unread: [...prev.unread, ...result.unread],
      }));
    } catch (error) {
      console.error("Failed to read bank messages.", error);
      setProblem("read");
    } finally {
      busy.current = false;
    }
  };

  const latest = useRef({ transactions, restore, onAdded, check, settings });
  useEffect(() => {
    latest.current = { transactions, restore, onAdded, check, settings };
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
      setSettings((prev) => ({ ...prev, on: true, since, unread: [] }));
      await check({ on: true, since });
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
