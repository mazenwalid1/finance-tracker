import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import { TransactionsProvider } from "./context/TransactionsContext";
import { BudgetsProvider } from "./features/budgets/BudgetsProvider";
import { MonthStartProvider } from "./features/month-start/MonthStartProvider";
import { PeopleProvider } from "./features/people/PeopleProvider";
import { createBackup } from "./lib/backup";
import { toLocalIsoDate } from "./lib/dates";
import type { Transaction } from "./types";

const renderApp = () =>
  render(
    <TransactionsProvider>
      <PeopleProvider>
        <BudgetsProvider>
          <MonthStartProvider>
            <App />
          </MonthStartProvider>
        </BudgetsProvider>
      </PeopleProvider>
    </TransactionsProvider>,
  );

const rent: Transaction = {
  id: "rent",
  type: "expense",
  amount: 900,
  category: "Rent",
  date: "2026-02-01",
};

const open = (view: string) =>
  act(() => {
    location.hash = view;
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  });

const saved = () => JSON.parse(localStorage.getItem("transactions") ?? "null");

describe("App", () => {
  afterEach(() => void vi.useRealTimers());

  it("adds a transaction and saves it", async () => {
    const user = userEvent.setup();
    renderApp();

    await user.click(screen.getByRole("button", { name: "Add transaction" }));
    await user.type(screen.getByLabelText("Amount"), "125.50");
    await user.type(screen.getByPlaceholderText("Food"), "Groceries");
    await user.click(screen.getByRole("button", { name: "Save transaction" }));

    expect(
      screen.getByRole("button", { name: /^Edit\s*Groceries/ }),
    ).toBeInTheDocument();
    expect(saved()).toMatchObject([
      { type: "expense", amount: 125.5, category: "Groceries" },
    ]);
  });

  it("rejects an empty form", async () => {
    const user = userEvent.setup();
    renderApp();

    await user.click(screen.getByRole("button", { name: "Add transaction" }));
    await user.click(screen.getByRole("button", { name: "Save transaction" }));

    expect(await screen.findByText("Enter an amount")).toBeInTheDocument();
    expect(saved()).toBeNull();
  });

  it("edits a transaction in place", async () => {
    const user = userEvent.setup();
    localStorage.setItem("transactions", JSON.stringify([rent]));
    renderApp();

    await user.click(screen.getByRole("button", { name: /^Edit\s*Rent/ }));
    const amount = screen.getByLabelText("Amount");
    expect(amount).toHaveValue(900);
    await user.clear(amount);
    await user.type(amount, "950.25");
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    expect(saved()).toMatchObject([{ ...rent, amount: 950.25 }]);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("can undo a delete", async () => {
    const user = userEvent.setup();
    localStorage.setItem("transactions", JSON.stringify([rent]));
    renderApp();

    await user.click(screen.getByRole("button", { name: /^Edit\s*Rent/ }));
    await user.click(screen.getByRole("button", { name: "Delete" }));
    expect(saved()).toEqual([]);
    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(saved()).toEqual([rent]);
  });

  it("changes the category for the whole shop, with undo", async () => {
    const user = userEvent.setup();
    const shop = { ...rent, id: "a", note: "SHOP", category: "Other" };
    const items = [
      shop,
      { ...shop, id: "b", date: "2026-01-01" },
      { ...shop, id: "chosen", category: "Gifts", date: "2026-01-01" },
      { ...shop, id: "elsewhere", note: "CAFE", date: "2026-01-01" },
    ];
    localStorage.setItem("transactions", JSON.stringify(items));
    renderApp();
    const categories = () =>
      saved().map((item: Transaction) => item.category);

    await user.click(screen.getAllByRole("button", { name: /^Edit\s*SHOP/ })[0]);
    await user.clear(screen.getByPlaceholderText("Food"));
    await user.type(screen.getByPlaceholderText("Food"), "Clothes");
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    expect(
      screen.getByText("Change 1 more from SHOP to Clothes?"),
    ).toBeVisible();
    expect(categories()).toEqual(["Clothes", "Other", "Gifts", "Other"]);

    await user.click(screen.getByRole("button", { name: "Change" }));
    expect(categories()).toEqual(["Clothes", "Clothes", "Gifts", "Other"]);
    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(categories()).toEqual(["Clothes", "Other", "Gifts", "Other"]);
  });

  it("reminds about a backup until later", async () => {
    const user = userEvent.setup();
    const items = Array.from({ length: 10 }, (_, i) => ({ ...rent, id: `${i}` }));
    localStorage.setItem("transactions", JSON.stringify(items));
    renderApp();

    expect(screen.getByText("Save a backup")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Later" }));
    expect(screen.queryByText("Save a backup")).not.toBeInTheDocument();
  });

  it("reuses the spelling of an existing category", async () => {
    const user = userEvent.setup();
    localStorage.setItem("transactions", JSON.stringify([rent]));
    renderApp();

    await user.click(screen.getByRole("button", { name: "Add transaction" }));
    await user.type(screen.getByLabelText("Amount"), "5.123");
    await user.type(screen.getByPlaceholderText("Food"), " rent ");
    await user.click(screen.getByRole("button", { name: "Save transaction" }));
    expect(await screen.findByText("Use at most 2 decimals")).toBeVisible();

    await user.clear(screen.getByLabelText(/^Amount/));
    await user.type(screen.getByLabelText(/^Amount/), "5.12");
    await user.click(screen.getByRole("button", { name: "Save transaction" }));
    expect(saved()[0]).toMatchObject({ amount: 5.12, category: "Rent" });
  });

  it("filters by type and clears filters", async () => {
    const user = userEvent.setup();
    const salary = { ...rent, id: "pay", type: "income", category: "Salary" };
    localStorage.setItem("transactions", JSON.stringify([rent, salary]));
    renderApp();

    open("activity");
    await user.click(screen.getByRole("button", { name: "Came in" }));
    expect(screen.getByText(/^1 of 2 shown/)).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(screen.getByText(/^2 of 2 shown/)).toBeVisible();
  });

  it("sets, changes and removes a budget", async () => {
    const user = userEvent.setup();
    const now = new Date();
    const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
    localStorage.setItem("transactions", JSON.stringify([{ ...rent, date }]));
    renderApp();

    open("budgets");
    const setLimit = async (amount: string) => {
      await user.clear(screen.getByLabelText("Monthly limit"));
      await user.type(screen.getByLabelText("Monthly limit"), amount);
      await user.click(screen.getByRole("button", { name: "Save budget" }));
    };
    const edit = () =>
      user.click(screen.getByRole("button", { name: "Change Rent budget" }));

    await user.click(screen.getByRole("button", { name: "Add budget" }));
    await user.type(screen.getByLabelText("Budget category"), "rent");
    await setLimit("1000");
    expect(await screen.findByText(/100\.00 left/)).toBeVisible();
    await edit();
    expect(screen.getByLabelText("Monthly limit")).toHaveValue(1000);
    await setLimit("800");
    expect(await screen.findByText(/100\.00 over/)).toBeVisible();
    expect(screen.getAllByRole("progressbar")).toHaveLength(1);

    await edit();
    await user.click(screen.getByRole("button", { name: "Remove" }));
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(await screen.findByText(/100\.00 over/)).toBeVisible();
  });

  it("adds pasted bank messages once, with the chosen category", async () => {
    const user = userEvent.setup();
    const sms =
      "Thank you for using BM card ***0000 now Debited by 75.50 EGP at SAMPLE SHOP on 05/03/2026 ,available now EGP 900.10";
    renderApp();

    open("activity");
    const paste = async () => {
      await user.click(screen.getByLabelText("Bank messages"));
      await user.paste(sms);
      await user.click(screen.getByRole("button", { name: "Read messages" }));
    };

    await paste();
    const category = screen.getByLabelText("Category for SAMPLE SHOP");
    await user.clear(category);
    await user.type(category, "Clothes");
    await user.click(screen.getByRole("button", { name: "Add 1 transaction" }));
    expect(saved()).toMatchObject([
      { type: "expense", amount: 75.5, category: "Clothes", note: "SAMPLE SHOP" },
    ]);

    await paste();
    expect(screen.getByText(/1 already added/)).toBeVisible();
    expect(saved()).toHaveLength(1);
  });

  it("opens a category from Home with the month filled in", async () => {
    const user = userEvent.setup();
    const now = new Date();
    const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    localStorage.setItem(
      "transactions",
      JSON.stringify([
        { ...rent, date: `${month}-01` },
        { ...rent, id: "old", date: "2020-01-01" },
      ]),
    );
    renderApp();

    await user.click(screen.getByRole("button", { name: /^Rent.*100%/ }));
    expect(await screen.findByText(/^1 of 2 shown/)).toBeVisible();
    expect(screen.getByLabelText("Category")).toHaveValue("Rent");
  });

  it("shows each bank on its own once there are two", async () => {
    const user = userEvent.setup();
    const date = toLocalIsoDate(new Date());
    const list = [
      { ...rent, id: "a", date, amount: 100, note: "One", bank: "Al Ahly" },
      { ...rent, id: "b", date, amount: 250, note: "Two", bank: "Arab Bank" },
      { ...rent, id: "c", date, amount: 30, note: "Three" },
    ];
    localStorage.setItem("transactions", JSON.stringify([list[0], list[2]]));
    const { unmount } = renderApp();
    expect(screen.queryByRole("heading", { name: "Banks" })).toBeNull();
    unmount();

    localStorage.setItem("transactions", JSON.stringify(list));
    renderApp();
    const section = within(
      screen.getByRole("heading", { name: "Banks" }).closest("section")!,
    );
    expect(
      section
        .getAllByRole("button")
        .map((b) => b.textContent!.replace(/\s/g, " ")),
    ).toEqual([
      "Al AhlyCame inEGP 0.00SpentEGP 100.00",
      "Arab BankCame inEGP 0.00SpentEGP 250.00",
      "No bankCame inEGP 0.00SpentEGP 30.00",
    ]);

    await user.click(section.getByRole("button", { name: /^Arab Bank/ }));
    expect(await screen.findByText(/^1 of 3 shown/)).toBeVisible();
    await user.selectOptions(screen.getByLabelText("Bank"), "No bank");
    await user.click(screen.getByRole("button", { name: /Three/ }));
    await user.selectOptions(
      screen.getByLabelText("Bank (optional)"),
      "Al Ahly",
    );
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    expect(saved()[2].bank).toBe("Al Ahly");
  });

  it("deletes everything and can undo it", async () => {
    const user = userEvent.setup();
    const data = {
      transactions: [
        { ...rent, note: "First" },
        { ...rent, id: "b", party: "SAMPLE NAME" },
      ],
      budgets: [{ category: "Rent", amount: 1000 }],
      people: [{ id: "p", names: ["SAMPLE NAME"], excluded: true }],
    };
    const stored = () =>
      Object.fromEntries(
        Object.keys(data).map((key) => [
          key,
          JSON.parse(localStorage.getItem(key)!),
        ]),
      );
    Object.entries(data).forEach(([key, value]) =>
      localStorage.setItem(key, JSON.stringify(value)),
    );
    renderApp();
    open("settings");
    const button = () => screen.getByRole("button", { name: "Delete all data" });

    await user.click(button());
    expect(screen.getByRole("dialog")).toHaveTextContent(
      "2 transactions1 budgetyour choices for people",
    );
    await user.click(screen.getByRole("button", { name: "Keep my data" }));
    expect(stored()).toEqual(data);

    await user.click(button());
    await user.click(screen.getByRole("button", { name: "Delete everything" }));
    expect(stored()).toEqual({ transactions: [], budgets: [], people: [] });
    expect(button()).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(stored()).toEqual(data);
  });

  it("counts a salary from the 29th in the next month everywhere", async () => {
    vi.useFakeTimers({ now: new Date(2027, 0, 10, 12), toFake: ["Date"] });
    const user = userEvent.setup();
    const text = (element: Element | null) =>
      element!.textContent!.replace(/\s/g, " ");
    const summary = () => text(screen.getByLabelText("Month summary"));
    const section = (title: string) =>
      text(screen.getByRole("heading", { name: title }).closest("section"));
    localStorage.setItem(
      "transactions",
      JSON.stringify([
        { ...rent, id: "s", type: "income", amount: 9000, category: "Salary", date: "2026-12-29", bank: "CIB" },
        { ...rent, id: "a", amount: 40, category: "Food", date: "2026-12-30", bank: "Al Ahly" },
        { ...rent, id: "b", amount: 500, category: "Food", date: "2026-12-28", bank: "CIB" },
        { ...rent, id: "p", amount: 70, category: "Transfers", date: "2026-12-31", party: "SAMPLE NAME", bank: "CIB" },
      ]),
    );
    localStorage.setItem(
      "budgets",
      JSON.stringify([{ category: "Food", amount: 1000 }]),
    );
    renderApp();
    expect(summary()).toContain("Came inEGP 0.00");
    expect(summary()).not.toContain("Dec 29");

    open("settings");
    await user.selectOptions(
      screen.getByLabelText("My month starts on day"),
      "29",
    );
    expect(screen.getByText(/^Jan 2027 is/)).toHaveTextContent(
      "Jan 2027 is Dec 29, 2026 to Jan 28.",
    );

    open("home");
    expect(summary()).toContain("Dec 29, 2026 to Jan 28");
    expect(summary()).toContain("Came inEGP 9,000.00");
    expect(summary()).toContain("SpentEGP 110.00");
    expect(summary()).toContain("Likely spent by Jan 28");
    expect(section("Budgets")).toContain("EGP 40.00 of");
    expect(section("Banks")).toContain("CIBCame inEGP 9,000.00SpentEGP 70.00");
    expect(section("People")).toContain("SAMPLE NAME");

    await user.click(screen.getByRole("button", { name: /^Food/ }));
    expect(await screen.findByText(/^1 of 4 shown/)).toBeVisible();
    expect(screen.getByLabelText("Date from")).toHaveValue("2026-12-29");
    expect(screen.getByLabelText("Date to")).toHaveValue("2027-01-28");

    open("budgets");
    expect(text(screen.getByRole("main"))).toContain("EGP 40.00 of");
    open("trends");
    expect(
      screen.getByRole("button", { name: /^Jan 2027: came in/ }),
    ).toHaveAccessibleName(/9,000\.00, spent.*110\.00/);
    expect(
      screen.getByRole("button", { name: /^Dec 2026: came in/ }),
    ).toHaveAccessibleName(/0\.00, spent.*500\.00/);
  });

  it("goes back one step at a time", async () => {
    const user = userEvent.setup();
    const today = toLocalIsoDate(new Date());
    localStorage.setItem(
      "transactions",
      JSON.stringify([
        { ...rent, date: today },
        { ...rent, id: "old", date: "2020-01-01" },
      ]),
    );
    renderApp();
    open("trends");
    const month = () => screen.getByLabelText("Month");
    const back = () => act(async () => {
      history.back();
      await new Promise((resolve) => setTimeout(resolve, 50));
    });

    await user.selectOptions(month(), "2020-01");
    await user.click(screen.getByRole("button", { name: /^Rent.*100%/ }));
    expect(await screen.findByText(/^1 of 2 shown/)).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(await screen.findByRole("heading", { name: "Trends" })).toBeVisible();
    expect(month()).toHaveValue("2020-01");

    // Back closes an open dialog before anything else.
    await user.click(screen.getByRole("button", { name: "Add transaction" }));
    expect(screen.getByRole("dialog")).toBeVisible();
    await back();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(month()).toHaveValue("2020-01");

    await back();
    expect(month()).toHaveValue(today.slice(0, 7));
    expect(screen.getByRole("heading", { name: "Trends" })).toBeVisible();
  });

  it("can leave an empty month in Trends", async () => {
    const user = userEvent.setup();
    const today = toLocalIsoDate(new Date());
    localStorage.setItem(
      "transactions",
      JSON.stringify([{ ...rent, date: today }]),
    );
    renderApp();
    open("trends");
    const bars = () => screen.getAllByRole("button", { name: /: came in/ });
    const names = bars().map((bar) => bar.getAttribute("aria-label"));

    await user.click(bars()[0]);
    expect(bars()[0]).toHaveAttribute("aria-pressed", "true");
    expect(bars().map((bar) => bar.getAttribute("aria-label"))).toEqual(names);
    await user.click(bars()[5]);
    expect(screen.getByLabelText("Month")).toHaveValue(today.slice(0, 7));

    // The figures follow Back too, not the month tapped last.
    const chart = within(bars()[0].closest("section")!);
    expect(chart.getByText("EGP 0.00")).toBeVisible();
    await act(async () => {
      history.back();
      await new Promise((resolve) => setTimeout(resolve, 50));
    });
    expect(bars()[0]).toHaveAttribute("aria-pressed", "true");
    expect(chart.getAllByText("EGP 0.00")).toHaveLength(2);

    // Six empty months still offer a way back.
    const options = within(screen.getByLabelText("Month")).getAllByRole("option");
    await user.selectOptions(screen.getByLabelText("Month"), options[12]);
    expect(bars()).toHaveLength(6);
    await user.selectOptions(
      screen.getByLabelText("Month"),
      today.slice(0, 7),
    );
    expect(bars().map((bar) => bar.getAttribute("aria-label"))).toEqual(names);
  });

  it("remembers the chosen theme", async () => {
    const user = userEvent.setup();
    renderApp();
    open("settings");
    const root = document.documentElement;

    await user.selectOptions(screen.getByLabelText("Theme"), "dark");
    expect(root.dataset.theme).toBe("dark");
    expect(localStorage.getItem("theme")).toBe("dark");

    await user.selectOptions(screen.getByLabelText("Theme"), "system");
    expect(root.dataset.theme).toBeUndefined();
    expect(localStorage.getItem("theme")).toBeNull();
  });

  it("picks up changes saved by another tab", () => {
    renderApp();
    localStorage.setItem("transactions", JSON.stringify([rent]));
    act(() => {
      window.dispatchEvent(new StorageEvent("storage", { key: "transactions" }));
    });

    expect(
      screen.getByRole("button", { name: /^Edit\s*Rent/ }),
    ).toBeVisible();
  });

  it("restores a backup without removing or repeating anything", async () => {
    const user = userEvent.setup();
    const food = { ...rent, id: "food", category: "Food" };
    localStorage.setItem("transactions", JSON.stringify([rent]));
    renderApp();

    open("settings");
    const file = new File(
      [createBackup({
          transactions: [rent, food],
          budgets: [{ category: "Food", amount: 50 }],
          people: [],
        })],
      "backup.json",
      { type: "application/json" },
    );
    await user.upload(screen.getByLabelText("Backup file"), file);

    expect(await screen.findByText("Restored 1 transaction and 1 budget.")).toBeVisible();
    expect(saved()).toEqual([food, rent]);
  });

  it("groups transfers by person and can leave someone out of the totals", async () => {
    const user = userEvent.setup();
    const date = toLocalIsoDate(new Date());
    const transfer = (
      id: string,
      type: Transaction["type"],
      amount: number,
      party: string,
    ): Transaction => ({
      id,
      type,
      amount,
      party,
      note: party.replaceAll("*", ""),
      category: "Transfers",
      date,
    });
    localStorage.setItem(
      "transactions",
      JSON.stringify([
        transfer("1", "expense", 100, "SARA A**"),
        transfer("2", "expense", 50, "SARA A**"),
        transfer("3", "income", 40, "SARA ALI"),
        transfer("4", "expense", 7, "OMAR B***"),
      ]),
    );
    renderApp();
    const spent = () =>
      screen.getByRole("region", { name: "Month summary" }).textContent;
    expect(spent()).toContain("157");

    await user.click(
      screen.getByRole("button", { name: /^SARA ALI\s*2 transfers.*150/ }),
    );
    const sheet = within(screen.getByRole("dialog"));
    expect(sheet.getByText("Went out overall").parentElement).toHaveTextContent(
      "110",
    );

    await user.click(sheet.getByLabelText(/Don't count in my totals/));
    expect(sheet.getAllByText(/Not counted/)).toHaveLength(3);

    await user.clear(sheet.getByLabelText("Name"));
    await user.type(sheet.getByLabelText("Name"), "Sara");
    await user.click(sheet.getByRole("button", { name: "Rename" }));
    expect(sheet.getByRole("heading", { name: "Sara" })).toBeVisible();
    await user.click(sheet.getByRole("button", { name: "Close" }));

    expect(spent()).not.toContain("157");
    expect(
      screen.getByRole("button", { name: /^Sara\s*2 transfers · Not counted/ }),
    ).toBeVisible();
    expect(JSON.parse(localStorage.getItem("people")!)).toMatchObject([
      { name: "Sara", names: ["SARA A**", "SARA ALI"], excluded: true },
    ]);
  });

  it("never overwrites unreadable saved data on its own", async () => {
    localStorage.setItem("transactions", "{broken");
    renderApp();

    expect(screen.getByRole("alert")).toHaveTextContent("could not be read");
    expect(localStorage.getItem("transactions")).toBe("{broken");
  });
});
