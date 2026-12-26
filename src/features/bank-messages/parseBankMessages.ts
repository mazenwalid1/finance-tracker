import { DAY_MS, toLocalIsoDate } from "../../lib/dates";
import type { Transaction } from "../../types";

/** A transaction found in a bank message. `note` is the shop or the sender. */
export type BankTransaction = Omit<Transaction, "category" | "note"> & {
  note: string;
};

/** Marks sent transfers. */
export const TRANSFER_ID = "transfer-";
/** The note when the bank hides the whole name. */
export const HIDDEN_NAME = "Instant transfer";

export type ParseResult = {
  found: BankTransaction[];
  /** Ids of sent transfers that the bank cancelled. */
  cancelled: string[];
  /** Lines that mention money but match no known format. */
  unread: string[];
};

type Pattern = {
  type: Transaction["type"];
  regex: RegExp;
  /** Sent to or received from a person. */
  transfer?: boolean;
  /** Gives the id from the reference number, so a cancellation can find it. */
  byReference?: boolean;
};

const AMOUNT = String.raw`(?<amount>\d[\d,]*(?:\.\d+)?)`;

// Whitespace is loose because copied messages can wrap.
const PATTERNS: Pattern[] = [
  // Banque Misr
  {
    type: "expense",
    regex: new RegExp(
      String.raw`BM\s+card\s+\**\d+\s+now\s+Debited\s+by\s+${AMOUNT}\s*EGP\s+(?:at|on)\s+(?<party>.+?)\s+on\s+(?<day>\d{1,2})/(?<month>\d{1,2})/(?<year>\d{4})(?:\s*,\s*available\s+now\s+EGP\s*[\d,]+(?:\.\d+)?)?`,
      "gis",
    ),
  },
  {
    type: "income",
    transfer: true,
    regex: new RegExp(
      String.raw`تم\s+[إا]ضافة\s+تحويل\s+لحظي\s+لحسابكم\s+رقم\s+\S+\s+بمبلغ\s+${AMOUNT}\s*(?:جم|جنيه)\s+من\s+(?<party>.+?)\s+رقم\s+مرجعي\s+\d+\s+يوم\s+(?<year>\d{4})-(?<month>\d{1,2})-(?<day>\d{1,2})`,
      "gs",
    ),
  },
  {
    type: "expense",
    transfer: true,
    byReference: true,
    regex: new RegExp(
      String.raw`تم\s+تنفيذ\s+تحويل\s+لحظي\s+من\s+حسابكم\s+رقم\s+\S+\s+بمبلغ\s+${AMOUNT}\s*(?:جم|جنيه)\s+[إا]ل[ىي]\s+(?<party>.+?)\s+رقم\s+مرجعي\s+(?<reference>\d+)\s+يوم\s+(?<year>\d{4})-(?<month>\d{1,2})-(?<day>\d{1,2})`,
      "gs",
    ),
  },
  // National Bank of Egypt (Al Ahly). Its transfers leave out the year.
  {
    type: "expense",
    regex: new RegExp(
      String.raw`تم\s+خصم\s+EGP\s*${AMOUNT}\s+من\s+بطاقة\s+المدفوعة\s+مقدما\s+رقم\s+\S+\s+عند\s+(?<party>.+?)\s+يوم\s+(?<day>\d{1,2})/(?<month>\d{1,2})/(?<year>\d{2})(?!\d)(?:\s+الساع[ةه]\s+[\d:]+)?(?:\s+المتاح\s+[\d,]+(?:\.\d+)?\s*EGP)?`,
      "gs",
    ),
  },
  {
    type: "income",
    transfer: true,
    regex: new RegExp(
      String.raw`تم\s+[إا]ضافة\s+تحويل\s+لحظي\s+لبطاقتكم\s+مسبقة\s+الدفع\s+بمبلغ\s+${AMOUNT}\s*(?:جم|جنيه)\s+من\s+(?<party>.+?)\s+رقم\s+مرجعي\s+\d+\s+يوم\s+(?<day>\d{1,2})-(?<month>\d{1,2})(?![\d-])`,
      "gs",
    ),
  },
  {
    type: "expense",
    transfer: true,
    byReference: true,
    regex: new RegExp(
      String.raw`تم\s+تنفيذ\s+تحويل\s+لحظي\s+من\s+بطاقتكم\s+مسبقة\s+الدفع\s+بمبلغ\s+${AMOUNT}\s*(?:جم|جنيه)\s+[إا]ل[ىي]\s+(?<party>.+?)\s+رقم\s+مرجعي\s+(?<reference>\d+)\s+يوم\s+(?<day>\d{1,2})-(?<month>\d{1,2})(?![\d-])`,
      "gs",
    ),
  },
];

const CANCELLED =
  /تم\s+[إا]لغاء\s+تحويل\s+مبلغ\s+من\s+حساب\s+رقم\s+\S+\s+بمبلغ\s+[\d,.]+\s*(?:جم|جنيه)\s+رقم\s+مرجعي\s+(\d+)/g;

const MONEY =
  /(?:\b(?:EGP|USD|EUR|GBP|SAR|AED)\b|جم|جنيه)\s*\d|\d\s*(?:\b(?:EGP|USD|EUR|GBP|SAR|AED)\b|(?:EGP|USD|EUR|GBP|SAR|AED)\b|جم|جنيه)|debited|credited/i;
export const ONE_TIME_CODE = /\bOTP\b|الكود/i;

/** Turns Arabic digits into 0-9 and drops invisible direction marks. */
const normalize = (text: string) =>
  text
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[\u200e\u200f\u061c\u202a-\u202e\u2066-\u2069]/g, "")
    .replace(/٫/g, ".")
    .replace(/٬/g, ",");

/** The same message always gets the same id, so it is only added once. */
const createId = (message: string) => {
  // cyrb53: a small non-cryptographic hash.
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (const char of message.replace(/\s+/g, " ").toLowerCase()) {
    const code = char.codePointAt(0)!;
    a = Math.imul(a ^ code, 2654435761);
    b = Math.imul(b ^ code, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return `sms-${(4294967296 * (2097151 & b) + (a >>> 0)).toString(36)}`;
};

const createTransferId = (reference: string) =>
  `${TRANSFER_ID}${createId(reference)}`;

/**
 * ATM messages repeat the machine name: "ATM1   ATM1" becomes "ATM1".
 * Transfers hide part of the name: "SAMPLE A*** B****" becomes "SAMPLE A B".
 * Card machines put their company first: "GEIDEA*SHOP" becomes "SHOP".
 */
export const cleanParty = (party: string) => {
  const name = party
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^(.+) \1$/, "$1")
    .replace(/^GEIDEA\s*\*\s*(?=\p{L})/iu, "");
  if (!name.includes("*")) return name;
  return /\p{L}/u.test(name)
    ? name.replace(/\*+(?=\s|$)/g, "").replace(/\s+/g, " ").trim()
    : HIDDEN_NAME;
};

const toIsoDate = (year: string, month: string, day: string) => {
  const iso = `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
  const date = new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === iso
    ? iso
    : null;
};

/** The last time this day came before the message was received. */
const findYear = (month: string, day: string, received: Date) => {
  // A day of slack, in case the phone's clock or time zone is behind.
  const latest = toLocalIsoDate(new Date(received.getTime() + DAY_MS));
  const thisYear = Number(latest.slice(0, 4));
  // Up to 8 years apart for February 29.
  for (let year = thisYear; year >= thisYear - 8; year--) {
    const date = toIsoDate(String(year), month, day);
    if (date && date <= latest) return date;
  }
  return null;
};

/**
 * Reads any number of messages. Everything stays on the device.
 * `received` gives the year when a message has only a day and a month.
 */
export function parseBankMessages(
  input: string,
  received = new Date(),
): ParseResult {
  let rest = normalize(input);
  const found = new Map<string, BankTransaction>();

  PATTERNS.forEach(({ type, regex, transfer, byReference }) => {
    rest = rest.replace(regex, (message: string, ...args: unknown[]) => {
      const groups = args.at(-1) as Record<string, string>;
      const amount = Number(groups.amount.replaceAll(",", ""));
      const { year, month, day } = groups;
      const date = year
        ? toIsoDate(year.length === 2 ? `20${year}` : year, month, day)
        : findYear(month, day, received);
      // Leave it in the text so it is reported as unread.
      if (!date || !(amount > 0)) return message;

      const id = byReference
        ? createTransferId(groups.reference)
        : createId(message);
      found.set(id, {
        id,
        type,
        amount,
        date,
        note: cleanParty(groups.party),
        ...(transfer && { party: groups.party.replace(/\s+/g, " ").trim() }),
      });
      return "";
    });
  });

  const cancelled: string[] = [];
  rest = rest.replace(CANCELLED, (_message, reference: string) => {
    const id = createTransferId(reference);
    cancelled.push(id);
    found.delete(id);
    return "";
  });

  return {
    cancelled,
    found: [...found.values()].sort((a, b) => b.date.localeCompare(a.date)),
    unread: rest
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => MONEY.test(line) && !ONE_TIME_CODE.test(line)),
  };
}
