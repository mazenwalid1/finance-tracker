import { App } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";
import { useEffect, useRef, useState } from "react";
import { useTransactions } from "../../context/transactions-context";
import { useStoredState } from "../../hooks/useStoredState";
import { DAY_MS } from "../../lib/dates";
import type { Transaction } from "../../types";
import { BankSmsPlugin } from "./bankSmsPlugin";
import { isFromMessage } from "./parseBankMessages";
import { readBankSms, readMissingDetails, type Sms } from "./readBankSms";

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
  const { transactions, restore, update, remove, storageError } =
    useTransactions();
  const { value: settings, setValue: setSettings } = useStoredState(
    "bank-sms",
    OFF,
    isSettings,
  );
  const [problem, setProblem] = useState<"permission" | "read" | null>(null);
  const busy = useRef(false);
  /** Goes up on a reset, so a check that is still running adds nothing. */
  const resets = useRef(0);
  /** Where to start once SMS is allowed in the phone's settings. */
  const waitingSince = useRef<number | null>(null);
  /** How many had no bank after the last look. */
  const incomplete = useRef(0);

  /** Older versions did not save the bank, or its spelling of a name. */
  const addMissingDetails = async () => {
    const startedAt = resets.current;
    const missing = latest.current.transactions.filter(
      (item) => isFromMessage(item) && item.bank === undefined,
    );
    if (missing.length === incomplete.current) return;
    const first = missing.map(({ date }) => date).sort()[0];
    const { messages } = await BankSmsPlugin.getMessages({
      since: new Date(`${first}T00:00:00`).getTime() - DAY_MS,
    });
    if (resets.current !== startedAt) return;
    const completed = readMissingDetails(
      messages,
      latest.current.transactions,
    );
    incomplete.current =
      missing.length -
      completed.filter(({ id }) => missing.some((item) => item.id === id))
        .length;
    if (completed.length > 0) latest.current.update(...completed);
  };

  const check = async ({ on, since, senders, unread }: Settings) => {
    // Without working storage, checked messages would be lost.
    if (!available || !on || busy.current || storageError) return;
    busy.current = true;
    const startedAt = resets.current;
    try {
      const { sms } = await BankSmsPlugin.checkPermissions();
      if (sms !== "granted") {
        setProblem("permission");
        return;
      }
      await addMissingDetails();
      const { messages: received } = await BankSmsPlugin.getMessages({ since });
      if (resets.current !== startedAt) return;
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

  const start = async (since: number) => {
    waitingSince.current = null;
    const next = { ...settings, on: true, since, unread: [] };
    setSettings(next);
    await check(next);
  };

  const onOpen = async () => {
    const since = waitingSince.current;
    if (since === null) return check(settings);
    const { sms } = await BankSmsPlugin.checkPermissions();
    if (sms === "granted") await start(since);
  };

  const latest = useRef({
    transactions,
    restore,
    update,
    remove,
    onChange,
    onOpen,
  });
  useEffect(() => {
    latest.current = {
      transactions,
      restore,
      update,
      remove,
      onChange,
      onOpen,
    };
  });

  useEffect(() => {
    if (!available) return;
    const checkNow = () => void latest.current.onOpen();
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
        waitingSince.current = since;
        setProblem("permission");
        return;
      }
      await start(since);
    },
    turnOff: () => {
      setProblem(null);
      setSettings((prev) => ({ ...prev, on: false, unread: [] }));
    },
    /** Turns it off and forgets everything. Returns a way to undo that. */
    reset: () => {
      resets.current++;
      waitingSince.current = null;
      incomplete.current = 0;
      setProblem(null);
      setSettings(OFF);
      return () => setSettings(settings);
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
