import { beforeEach, describe, expect, it, vi } from "vitest";

const database = vi.hoisted(() => ({
  items: {} as Record<string, string>,
  broken: false,
}));

vi.mock("@capacitor/core", () => ({
  Capacitor: { isNativePlatform: () => true },
  registerPlugin: () => ({
    readAll: async () => {
      if (database.broken) throw new Error("broken");
      return { items: { ...database.items } };
    },
    write: async ({ items }: { items: Record<string, string | null> }) => {
      if (database.broken) throw new Error("broken");
      Object.entries(items).forEach(([key, value]) => {
        if (value === null) delete database.items[key];
        else database.items[key] = value;
      });
    },
  }),
}));

/** Starts the app again: a new module with the same database. */
const start = async () => {
  vi.resetModules();
  const { openStorage, storage } = await import("./storage");
  await openStorage();
  return storage;
};

describe("Android storage", () => {
  beforeEach(() => {
    database.items = {};
    database.broken = false;
  });

  it("copies existing data once", async () => {
    localStorage.setItem("transactions", "old");
    const first = await start();
    expect(first.getItem("transactions")).toBe("old");

    await first.setItem("transactions", "new");
    expect((await start()).getItem("transactions")).toBe("new");

    await first.removeItem("transactions");
    expect((await start()).getItem("transactions")).toBeNull();
  });

  it("reports a failed save", async () => {
    const storage = await start();
    database.broken = true;
    await expect(storage.setItem("budgets", "[]")).rejects.toThrow();
  });

  it("does not show old data when the database cannot be opened", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    localStorage.setItem("transactions", "old");
    database.broken = true;
    const storage = await start();
    expect(() => storage.getItem("transactions")).toThrow();
    expect(() => storage.setItem("transactions", "x")).toThrow();
  });
});
