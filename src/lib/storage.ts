import { Capacitor, registerPlugin } from "@capacitor/core";

type Items = Record<string, string | null>;

/** Android only. See DatabasePlugin.java. */
const Database = registerPlugin<{
  readAll(): Promise<{ items: Record<string, string> }>;
  write(options: { items: Items }): Promise<void>;
}>("Database");

type Store = {
  getItem(key: string): string | null;
  /** Rejects when the value could not be saved. */
  setItem(key: string, value: string): Promise<void> | void;
  removeItem(key: string): Promise<void> | void;
};

/** Set once the data from before the database existed has been copied. */
const COPIED = "copied-from-web-storage";
const OLD_KEYS = ["transactions", "budgets", "bank-sms"];

const failed: Store = {
  getItem() {
    throw new Error("The database could not be opened.");
  },
  setItem() {
    throw new Error("The database could not be opened.");
  },
  removeItem() {
    throw new Error("The database could not be opened.");
  },
};

let store: Store | null = null;

/** Browsers use localStorage. The Android app uses a database. */
export const storage: Store = {
  getItem: (key) => (store ?? localStorage).getItem(key),
  setItem: (key, value) => (store ?? localStorage).setItem(key, value),
  removeItem: (key) => (store ?? localStorage).removeItem(key),
};

/** Keeps everything in memory, so each visit starts with `items`. */
export function openDemoStorage(items: Record<string, string>) {
  const values = new Map(Object.entries(items));
  store = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => void values.set(key, value),
    removeItem: (key) => void values.delete(key),
  };
}

/**
 * Deletes the copy left from before the database existed. Browsers still use
 * that storage, so nothing happens there.
 */
export function deleteOldCopy() {
  if (!Capacitor.isNativePlatform()) return;
  OLD_KEYS.forEach((key) => localStorage.removeItem(key));
}

/** Must finish before the app reads any data. */
export async function openStorage() {
  if (!Capacitor.isNativePlatform()) return;
  try {
    const { items } = await Database.readAll();
    if (!items[COPIED]) {
      // The old copy stays where it is, but is not used again.
      OLD_KEYS.forEach((key) => {
        const value = localStorage.getItem(key);
        if (value !== null) items[key] = value;
      });
      items[COPIED] = "1";
      await Database.write({ items });
    }

    const values = new Map(Object.entries(items));
    store = {
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => {
        values.set(key, value);
        return Database.write({ items: { [key]: value } });
      },
      removeItem: (key) => {
        values.delete(key);
        return Database.write({ items: { [key]: null } });
      },
    };
  } catch (error) {
    console.error("Failed to open the database.", error);
    // Never fall back to older data: changes to it would be lost.
    store = failed;
  }
}
