import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import App from "./App";
import { TransactionsProvider } from "./context/TransactionsContext";

const renderApp = () =>
  render(
    <TransactionsProvider>
      <App />
    </TransactionsProvider>,
  );

const saved = () => JSON.parse(localStorage.getItem("transactions") ?? "null");

describe("App", () => {
  it("adds a transaction and saves it", async () => {
    const user = userEvent.setup();
    renderApp();

    await user.click(screen.getByRole("button", { name: "+ Add transaction" }));
    await user.type(screen.getByLabelText("Amount"), "125.50");
    await user.type(screen.getByPlaceholderText("Food"), "Groceries");
    await user.click(screen.getByRole("button", { name: "Save transaction" }));

    const table = screen.getByRole("table");
    expect(within(table).getByText("Groceries")).toBeInTheDocument();
    expect(saved()).toMatchObject([
      { type: "expense", amount: 125.5, category: "Groceries" },
    ]);
  });

  it("rejects an empty form", async () => {
    const user = userEvent.setup();
    renderApp();

    await user.click(screen.getByRole("button", { name: "+ Add transaction" }));
    await user.click(screen.getByRole("button", { name: "Save transaction" }));

    expect(await screen.findByText("Enter an amount")).toBeInTheDocument();
    expect(saved()).toBeNull();
  });

  it("never overwrites unreadable saved data on its own", async () => {
    localStorage.setItem("transactions", "{broken");
    renderApp();

    expect(screen.getByRole("alert")).toHaveTextContent("could not be read");
    expect(localStorage.getItem("transactions")).toBe("{broken");
  });
});
