import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "../../App";
import { TransactionsProvider } from "../../context/TransactionsContext";
import { BudgetsProvider } from "../budgets/BudgetsProvider";
import { readBankSms, type Sms } from "./readBankSms";

const phone = vi.hoisted(() => ({
  permission: "granted",
  inbox: [] as Sms[],
  resume: () => {},
}));

vi.mock("@capacitor/core", async (original) => ({
  ...(await original<object>()),
  Capacitor: { isNativePlatform: () => true },
  SystemBars: { setStyle: async () => {} },
}));
vi.mock("@capacitor/app", () => ({
  App: {
    addListener: async (event: string, listener: () => void) => {
      if (event === "resume") phone.resume = listener;
      return { remove: async () => {} };
    },
  },
}));
vi.mock("./bankSmsPlugin", () => ({
  BankSmsPlugin: {
    checkPermissions: async () => ({ sms: phone.permission }),
    requestPermissions: async () => ({ sms: phone.permission }),
    getMessages: async ({ since }: { since: number }) => ({
      messages: phone.inbox.filter((sms) => sms.date > since),
    }),
    openSettings: async () => {},
  },
}));

const now = new Date();
const today = `${String(now.getDate()).padStart(2, "0")}/${String(now.getMonth() + 1).padStart(2, "0")}/${now.getFullYear()}`;
const purchase = (amount: string, date: number, sender = "BANK"): Sms => ({
  sender,
  date,
  text: `Thank you for using BM card ***0000 now Debited by ${amount} EGP at SAMPLE SHOP on ${today} ,available now EGP 900.10`,
});
const sms = (sender: string, text: string): Sms => ({ sender, text, date: 1 });

describe("readBankSms", () => {
  it("reports unread messages only from senders known to be a bank", () => {
    const unknown = "Your account was debited 50 EGP";
    const messages = [sms("BANK", unknown), sms("SHOP", unknown)];
    expect(readBankSms(messages, [], []).unread).toEqual([]);
    expect(readBankSms(messages, [], ["BANK"]).unread).toEqual([messages[0]]);
    expect(
      readBankSms([...messages, purchase("10", 2)], [], []),
    ).toMatchObject({ senders: ["BANK"], unread: [messages[0]] });
  });

  it("never keeps a one-time code", () => {
    const code = sms("BANK", "OTP: 00000\nfor a payment of EGP 50");
    expect(readBankSms([code], [], ["BANK"]).unread).toEqual([]);
  });
});

describe("bank messages in the app", () => {
  const saved = () =>
    JSON.parse(localStorage.getItem("transactions") ?? "[]") as {
      amount: number;
    }[];
  const renderApp = () =>
    render(
      <TransactionsProvider>
        <BudgetsProvider>
          <App />
        </BudgetsProvider>
      </TransactionsProvider>,
    );
  const turnOn = async () => {
    location.hash = "settings";
    renderApp();
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Turn on" }));
    return user;
  };

  beforeEach(() => {
    phone.permission = "granted";
    phone.inbox = [purchase("40", now.getTime())];
  });

  it("does nothing until it is turned on", async () => {
    renderApp();
    await act(async () => phone.resume());
    expect(saved()).toEqual([]);
  });

  it("adds old messages, then new ones when the app opens again", async () => {
    await turnOn();
    await waitFor(() => expect(saved()).toHaveLength(1));

    phone.inbox.push(purchase("60", now.getTime() + 1));
    await act(async () => phone.resume());
    await waitFor(() =>
      expect(saved().map((t) => t.amount)).toEqual([60, 40]),
    );
  });

  it("does not bring back undone transactions", async () => {
    const user = await turnOn();
    await user.click(await screen.findByRole("button", { name: "Undo" }));
    expect(saved()).toEqual([]);
    await act(async () => phone.resume());
    expect(saved()).toEqual([]);
  });

  it("explains a missing permission", async () => {
    phone.permission = "denied";
    await turnOn();
    expect(await screen.findByRole("alert")).toHaveTextContent("SMS");
    expect(screen.getByRole("button", { name: "Turn on" })).toBeInTheDocument();
  });
});
