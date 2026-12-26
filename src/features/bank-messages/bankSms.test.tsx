import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "../../App";
import { TransactionsProvider } from "../../context/TransactionsContext";
import { BudgetsProvider } from "../budgets/BudgetsProvider";
import { MonthStartProvider } from "../month-start/MonthStartProvider";
import { PeopleProvider } from "../people/PeopleProvider";
import type { Transaction } from "../../types";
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
    getInfo: async () => ({ version: "1.0.42" }),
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

const SENT =
  "تم تنفيذ تحويل لحظي من حسابكم رقم xxx0000 بمبلغ 140 جم إلى SAMPLE A**** رقم مرجعي 200000000001 يوم 2026-03-10 الساعه 23:59";
const CANCELLED =
  "تم إلغاء تحويل مبلغ من حساب رقم xxx0000 بمبلغ 140 جم رقم مرجعي 200000000001 يوم 2026-03-10 الساعه 23:59 من خلال شبكة التحويل اللحظي";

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

  it("uses the date an SMS arrived when it has no year", () => {
    const text =
      "تم إضافة تحويل لحظي لبطاقتكم مسبقة الدفع بمبلغ 60.00 جم من SAMPLE رقم مرجعي 300000000001 يوم 24-12 الساعة 19:30";
    const old = { ...sms("BANK", text), date: new Date(2024, 11, 24).getTime() };
    expect(readBankSms([old], [], []).added[0].date).toBe("2024-12-24");
  });

  it("matches a cancellation to its transfer", () => {
    const [transfer, cancellation] = [sms("BANK", SENT), sms("BANK", CANCELLED)];
    expect(readBankSms([transfer, cancellation], [], [])).toMatchObject({
      added: [],
      removed: [],
      unread: [],
    });
    const { added } = readBankSms([transfer], [], []);
    expect(readBankSms([cancellation], added, []).removed).toEqual(added);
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
        <PeopleProvider>
          <BudgetsProvider>
            <MonthStartProvider><App /></MonthStartProvider>
          </BudgetsProvider>
        </PeopleProvider>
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

  it("reads waiting messages again after an update", async () => {
    localStorage.setItem(
      "bank-sms",
      JSON.stringify({
        on: true,
        since: now.getTime(),
        senders: ["BANK"],
        unread: [sms("BANK", SENT), sms("BANK", "debited 5 EGP")],
      }),
    );
    renderApp();
    await waitFor(() => expect(saved()).toMatchObject([{ amount: 140 }]));
    await waitFor(() =>
      expect(
        JSON.parse(localStorage.getItem("bank-sms")!).unread,
      ).toMatchObject([{ text: "debited 5 EGP" }]),
    );
  });

  it("removes a saved transfer once the bank cancels it", async () => {
    phone.inbox = [{ ...sms("BANK", SENT), date: now.getTime() }];
    await turnOn();
    await waitFor(() => expect(saved()).toHaveLength(1));
    phone.inbox.push({ ...sms("BANK", CANCELLED), date: now.getTime() + 1 });
    await act(async () => phone.resume());
    await waitFor(() => expect(saved()).toEqual([]));
    expect(screen.getByText("Removed 1 cancelled")).toBeInTheDocument();
  });

  it("adds the bank to purchases saved by an older version", async () => {
    await turnOn();
    await waitFor(() => expect(saved()).toHaveLength(1));
    const [item] = saved() as Transaction[];
    expect(item.bank).toBe("Banque Misr");
    cleanup();
    const byHand = { ...item, id: "by-hand", bank: undefined };
    localStorage.setItem(
      "transactions",
      JSON.stringify([{ ...item, bank: undefined, category: "Gifts" }, byHand]),
    );
    renderApp();
    await waitFor(() =>
      expect(saved()).toEqual([
        { ...item, category: "Gifts" },
        JSON.parse(JSON.stringify(byHand)),
      ]),
    );
  });

  it("adds the bank's name to transfers saved by an older version", async () => {
    const message = { ...sms("BANK", SENT), date: Date.UTC(2026, 2, 10, 22) };
    const [old] = readBankSms([message], [], []).added;
    localStorage.setItem(
      "transactions",
      JSON.stringify([
        { ...old, party: undefined, bank: undefined, category: "Gifts" },
      ]),
    );
    localStorage.setItem(
      "bank-sms",
      JSON.stringify({
        on: true,
        since: message.date,
        senders: ["BANK"],
        unread: [],
      }),
    );
    phone.inbox = [message];
    renderApp();
    await waitFor(() =>
      expect(saved()).toEqual([
        { ...old, party: "SAMPLE A****", category: "Gifts" },
      ]),
    );
  });

  it("adds nothing after everything is deleted, until that is undone", async () => {
    await turnOn();
    await waitFor(() => expect(saved()).toHaveLength(1));
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Delete all data" }));
    await user.click(screen.getByRole("button", { name: "Delete everything" }));
    expect(saved()).toEqual([]);
    phone.inbox.push(purchase("75.00", now.getTime() + 1));
    await act(async () => phone.resume());
    expect(saved()).toEqual([]);

    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(saved()).toHaveLength(1);
    await act(async () => phone.resume());
    await waitFor(() => expect(saved()).toHaveLength(2));
  });

  it("shows the app version in Settings", async () => {
    await turnOn();
    expect(await screen.findByText(/You have version 1\.0\.42/)).toBeVisible();
  });

  it("can be turned on from Home at first use", async () => {
    location.hash = "home";
    renderApp();
    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "Turn on" }));
    await waitFor(() => expect(saved()).toHaveLength(1));
    expect(
      await screen.findByRole("heading", { name: "Recent" }),
    ).toBeVisible();
  });

  it("starts by itself once SMS is allowed in the phone's settings", async () => {
    phone.permission = "denied";
    await turnOn();
    await screen.findByRole("alert");
    await act(async () => phone.resume());
    expect(saved()).toEqual([]);

    phone.permission = "granted";
    await act(async () => phone.resume());
    await waitFor(() => expect(saved()).toHaveLength(1));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("explains a missing permission", async () => {
    phone.permission = "denied";
    await turnOn();
    expect(await screen.findByRole("alert")).toHaveTextContent("SMS");
    expect(screen.getByRole("button", { name: "Turn on" })).toBeInTheDocument();
  });
});
