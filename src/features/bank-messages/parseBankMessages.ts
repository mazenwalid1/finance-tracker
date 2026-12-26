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
/** The note when the bank does not name the shop. */
export const UNNAMED_SHOP = "Card purchase";

export type ParseResult = {
  found: BankTransaction[];
  /** Ids of sent transfers that the bank cancelled. */
  cancelled: string[];
  /** Lines that mention money but match no known format. */
  unread: string[];
};

type Pattern = {
  bank: string;
  type: Transaction["type"];
  /** Without a day, the transaction gets the day the message was received. */
  regex: RegExp;
  /** Used when the message names no shop or person. */
  note?: string;
  /** Sent to or received from a person. */
  transfer?: boolean;
  /** Gives the id from the reference number, so a cancellation can find it. */
  byReference?: boolean;
};

const NUMBER = String.raw`\d[\d,]*(?:\.\d+)?`;
const AMOUNT = `(?<amount>${NUMBER})`;
const SLASH_DATE = String.raw`(?<day>\d{1,2})/(?<month>\d{1,2})/(?<year>\d{4}|\d{2})(?!\d)`;
const DASH_DATE = SLASH_DATE.replaceAll("/", "-");

// Whitespace is loose because copied messages can wrap.
const PATTERNS: Pattern[] = [
  // Banque Misr
  {
    bank: "Banque Misr",
    type: "expense",
    regex: new RegExp(
      String.raw`BM\s+card\s+\**\d+\s+now\s+Debited\s+by\s+${AMOUNT}\s*EGP\s+(?:at|on)\s+(?<party>.+?)\s+on\s+(?<day>\d{1,2})/(?<month>\d{1,2})/(?<year>\d{4})(?:\s*,\s*available\s+now\s+EGP\s*[\d,]+(?:\.\d+)?)?`,
      "gis",
    ),
  },
  {
    bank: "Banque Misr",
    type: "income",
    transfer: true,
    regex: new RegExp(
      String.raw`تم\s+[إا]ضافة\s+تحويل\s+لحظي\s+لحسابكم\s+رقم\s+\S+\s+بمبلغ\s+${AMOUNT}\s*(?:جم|جنيه)\s+من\s+(?<party>.+?)\s+رقم\s+مرجعي\s+\d+\s+يوم\s+(?<year>\d{4})-(?<month>\d{1,2})-(?<day>\d{1,2})`,
      "gs",
    ),
  },
  {
    bank: "Banque Misr",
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
    bank: "Al Ahly",
    type: "expense",
    regex: new RegExp(
      String.raw`تم\s+خصم\s+EGP\s*${AMOUNT}\s+من\s+بطاقة\s+المدفوعة\s+مقدما\s+رقم\s+\S+\s+عند\s+(?<party>.+?)\s+يوم\s+(?<day>\d{1,2})/(?<month>\d{1,2})/(?<year>\d{2})(?!\d)(?:\s+الساع[ةه]\s+[\d:]+)?(?:\s+المتاح\s+[\d,]+(?:\.\d+)?\s*EGP)?`,
      "gs",
    ),
  },
  {
    bank: "Al Ahly",
    type: "income",
    transfer: true,
    regex: new RegExp(
      String.raw`تم\s+[إا]ضافة\s+تحويل\s+لحظي\s+لبطاقتكم\s+مسبقة\s+الدفع\s+بمبلغ\s+${AMOUNT}\s*(?:جم|جنيه)\s+من\s+(?<party>.+?)\s+رقم\s+مرجعي\s+\d+\s+يوم\s+(?<day>\d{1,2})-(?<month>\d{1,2})(?![\d-])`,
      "gs",
    ),
  },
  {
    bank: "Al Ahly",
    type: "expense",
    transfer: true,
    byReference: true,
    regex: new RegExp(
      String.raw`تم\s+تنفيذ\s+تحويل\s+لحظي\s+من\s+بطاقتكم\s+مسبقة\s+الدفع\s+بمبلغ\s+${AMOUNT}\s*(?:جم|جنيه)\s+[إا]ل[ىي]\s+(?<party>.+?)\s+رقم\s+مرجعي\s+(?<reference>\d+)\s+يوم\s+(?<day>\d{1,2})-(?<month>\d{1,2})(?![\d-])`,
      "gs",
    ),
  },
  // Arab Bank
  {
    bank: "Arab Bank",
    type: "expense",
    regex: new RegExp(
      // The shop must not run on into the next message.
      String.raw`(?:A\s+)?Trx\s+using\s+Card\s+\S+\s+from\s+(?<party>(?:(?!\sfor\s+[A-Z]{3}\s).)+?)\s+for\s+EGP\s*${AMOUNT}\s+on\s+(?<day>\d{1,2})-(?<month>[A-Z]+)-(?<year>\d{4})(?:\s+at\s+[\d:]+(?:\s+GMT\s*[+-]?\d+)?)?(?:\.?\s*Available\s+balance\s+is\s+EGP\s*-?${NUMBER})?`,
      "gis",
    ),
  },
  {
    bank: "Arab Bank",
    type: "income",
    regex: new RegExp(
      String.raw`تم\s+عكس\s+حركة\s+بمبلغ\s+${AMOUNT}\s*جنيه\s+مصري\s+من\s+(?<party>.+?)\s+بتاريخ\s+(?<day>\d{1,2})-(?<month>\p{L}+)-(?<year>\d{4})\s+لبطاقتك\s+#?\s*\S+(?:\s+الرصيد\s+المتوفر\s+-?${NUMBER}\s*جنيه)?`,
      "gsu",
    ),
  },
  {
    bank: "Arab Bank",
    type: "expense",
    note: "ATM withdrawal",
    regex: new RegExp(
      String.raw`${AMOUNT}\s+سحب\s+صراف\s+من\s+حسابكم\s+\S+(?:\s*\.\s*الرصيد\s+-?${NUMBER})?`,
      "gs",
    ),
  },
  {
    bank: "Arab Bank",
    type: "income",
    note: "ATM withdrawal cancelled",
    regex: new RegExp(
      String.raw`EGP\s*${AMOUNT}\s+قيد\s+لحساب\s+\S+\s+[إا]لغاء\s+سحب\s+صراف`,
      "gs",
    ),
  },
  {
    bank: "Arab Bank",
    type: "expense",
    note: UNNAMED_SHOP,
    regex: new RegExp(
      String.raw`شراء\s+بمبلغ\s+EGP\s*${AMOUNT}\s+من\s+حساب\s+\S+(?:\s*\.\s*الرصيد\s+المتوفر\s+-?${NUMBER})?`,
      "gs",
    ),
  },
  {
    bank: "Arab Bank",
    type: "income",
    note: "Salary",
    regex: new RegExp(
      String.raw`قيد\s+راتب\s+بمبلغ\s+EGP\s*${AMOUNT}\s+لحساب\s+\S+\s+بتاريخ\s+${SLASH_DATE}`,
      "gs",
    ),
  },
  {
    bank: "Arab Bank",
    type: "income",
    transfer: true,
    regex: new RegExp(
      String.raw`تم\s+[إا]ضافة\s+تحويل\s+لحظي\s+بمبلغ\s+${AMOUNT}\s+[إا]ل[ىي]\s+حسابك\s+\S+\s+من\s+(?<party>.+?)\s+في\s+${SLASH_DATE}(?:\s+[\d:]+)?\s+رقم\s+مرجعي\s*\d+`,
      "gs",
    ),
  },
  {
    bank: "Arab Bank",
    type: "expense",
    transfer: true,
    byReference: true,
    regex: new RegExp(
      String.raw`تم\s+تنفيذ\s+تحويل\s+لحظي\s+بمبلغ\s+EGP\s*${AMOUNT}\s+بتاريخ\s+${SLASH_DATE}(?:\s+[\d:]+)?\s*\.?\s*من\s+حسابك\s+\S+\s+[إا]ل[ىي]\s+(?<party>.+?)\s*\.?\s*رقم\s+مرجعي\s*(?<reference>\d+)(?:\s*\.?\s*الرصيد\s+المتوفر\s+EGP\s*-?${NUMBER})?`,
      "gs",
    ),
  },
  // CIB. Its sent transfers do not say who they went to.
  {
    bank: "CIB",
    type: "expense",
    regex: new RegExp(
      String.raw`تم\s+خصم\s+مبلغ\s+EGP\s*${AMOUNT}\s+من\s+بطاقة\s+[^\d*]+?\s+المنتهية\s+بـ?\s*\S+\s+عند\s+(?<party>.+?)\s+في\s+${SLASH_DATE}(?:\s+[\d:]+)?(?:\s*[.،,]?\s*الرصيد\s+المتاح\s+(?:EGP\s*)?-?${NUMBER}(?:\s*EGP)?)?`,
      "gs",
    ),
  },
  {
    bank: "CIB",
    type: "expense",
    note: "ATM withdrawal",
    regex: new RegExp(
      String.raw`تم\s+سحب\s+مبلغ\s+EGP\s*${AMOUNT}\s+من\s+بطاقة\s+[^\d*]+?\s+المنتهية\s+بـ?\s*\S+\s+من\s+.+?\s+في\s+${SLASH_DATE}(?:\s+[\d:]+)?(?:\s*[.،,]?\s*الرصيد\s+المتاح\s+(?:EGP\s*)?-?${NUMBER}(?:\s*EGP)?)?`,
      "gs",
    ),
  },
  {
    bank: "CIB",
    type: "income",
    regex: new RegExp(
      String.raw`تم\s+[إا]ضافة\s+المعاملة\s+من\s+(?<party>(?:(?!\sبقيمة\s).)+?)\s+بقيمة\s+${AMOUNT}\s*EGP\s+[إا]ل[ىي]\s+بطاقتك\s+المنتهية\s+بـ?\s*\S+(?:\s*[.،,]?\s*الرصيد\s+المتاح\s+(?:EGP\s*)?-?${NUMBER}(?:\s*EGP)?)?`,
      "gs",
    ),
  },
  {
    bank: "CIB",
    type: "income",
    regex: new RegExp(
      String.raw`تم\s+[إا]ضافة\s+المعاملة\s+الخاصة\s+بـ?\s*(?<party>(?:(?!\sعلى\s+بطاقتكم).)+?)\s+على\s+بطاقتكم\s+المنتهية\s+بـ?\s*\S+\s+بقيمة\s+EGP\s*${AMOUNT}\s+بتاريخ\s+${DASH_DATE}`,
      "gs",
    ),
  },
  {
    bank: "CIB",
    type: "expense",
    note: HIDDEN_NAME,
    transfer: true,
    byReference: true,
    regex: new RegExp(
      String.raw`تم\s+تنفيذ\s+تحويل\s+لحظي\s+بمبلغ\s+${AMOUNT}\s*(?:جم|جنيه)\s+من\s+حسابك\s+المنتهي\s+بـ?\s*\S+\s+برقم\s+مرجعي\s+(?<reference>\w+)\s+بتاريخ\s+${DASH_DATE}`,
      "gs",
    ),
  },
  {
    bank: "CIB",
    type: "income",
    transfer: true,
    regex: new RegExp(
      String.raw`تم\s+تنفيذ\s+تحويل\s+لحظي\s+بمبلغ\s+${AMOUNT}\s*(?:جم|جنيه)\s+[إا]ل[ىي]\s+حسابك\s+المنتهي\s+بـ?\s*\S+\s+من\s+(?<party>.+?)\s+برقم\s+مرجعي\s+\w+\s+بتاريخ\s+${DASH_DATE}`,
      "gs",
    ),
  },
  {
    bank: "CIB",
    type: "expense",
    transfer: true,
    byReference: true,
    regex: new RegExp(
      String.raw`تم\s+خصم\s+مبلغ\s+EGP\s*${AMOUNT}\s+من\s+حساب\s+\S+\s+عبر\s+شبكة\s+المدفوعات\s+اللحظية\s+\(IPN\)\s+من\s+.+?\s+بتاريخ\s+${DASH_DATE}(?:\s+[\d:]+)?\s+[إا]ل[ىي]\s+(?<party>.+?)\s+برقم\s+مرجعي\s+(?<reference>\w+)`,
      "gs",
    ),
  },
  {
    bank: "CIB",
    type: "income",
    transfer: true,
    regex: new RegExp(
      String.raw`تم\s+تحويل\s+مبلغ\s+EGP\s*${AMOUNT}\s+على\s+حسابكم\s+لدينا\s+من\s+(?<party>[^\n]+?)\s*\.?\s*(?:\n|$)`,
      "g",
    ),
  },
];

/** Money that did not move. */
const IGNORED = [
  // Declined purchases.
  /تم\s+رفض\s+المعاملة\s+على\s+بطاقتك(?:(?!الرصيد).)+(?:الرصيد\s*\.?\s*)+المتاح\s+[\d,.]+\s*EGP/gs,
  // Card statements: what is owed was already counted when it was spent.
  /تم\s+[إا]صدار\s+كشف\s+حساب\s+البطاقة.+?الحد\s+ال[أا]دن[ىي]\s+للسداد\s+[\d,.]+\s*\S+\s+\S+/gs,
];
/** Small print that only offers have. */
const OFFER = /تطبق الشروط/;
const ARABIC_MARKS = /[\u064b-\u0652]/g;

const CANCELLED =
  /تم\s+[إا]لغاء\s+تحويل\s+مبلغ\s+من\s+حساب\s+رقم\s+\S+\s+بمبلغ\s+[\d,.]+\s*(?:جم|جنيه)\s+رقم\s+مرجعي\s+(\d+)/g;

const MONEY =
  /(?:\b(?:EGP|USD|EUR|GBP|SAR|AED)\b|جم|جنيه)\s*\d|\d\s*(?:\b(?:EGP|USD|EUR|GBP|SAR|AED)\b|(?:EGP|USD|EUR|GBP|SAR|AED)\b|جم|جنيه)|debited|credited/i;
export const ONE_TIME_CODE =
  /\bOTP\b|one[- ]time|pass(?:word|code)|verification code|الكود|رمز|كلمة (?:ال)?(?:سر|مرور)/i;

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

/** Whether it was read from a message, not added by hand. */
export const isFromMessage = ({ id }: Pick<Transaction, "id">) =>
  id.startsWith("sms-") || id.startsWith(TRANSFER_ID);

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

const MONTHS = [
  ["jan", "يناير"],
  ["feb", "فبراير"],
  ["mar", "مارس"],
  ["apr", "ابريل"],
  ["may", "مايو"],
  ["jun", "يونيو", "يونيه"],
  ["jul", "يوليو", "يوليه"],
  ["aug", "اغسطس"],
  ["sep", "سبتمبر"],
  ["oct", "اكتوبر"],
  ["nov", "نوفمبر"],
  ["dec", "ديسمبر"],
];

/** "12", "Dec" and "ديسمبر" become "12". Other words become "0". */
const toMonthNumber = (month: string) => {
  if (/^\d+$/.test(month)) return month;
  const name = month.toLowerCase().replace(/[أإ]/g, "ا");
  const index = MONTHS.findIndex((names) =>
    names.some((item) => name.startsWith(item)),
  );
  return String(index + 1);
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
 * `received` gives the year or the whole date when a message leaves it out.
 */
export function parseBankMessages(
  input: string,
  received = new Date(),
): ParseResult {
  let rest = normalize(input);
  const found = new Map<string, BankTransaction>();

  PATTERNS.forEach(({ bank, type, regex, note, transfer, byReference }) => {
    rest = rest.replace(regex, (message: string, ...args: unknown[]) => {
      const groups = args.at(-1) as Record<string, string>;
      const amount = Number(groups.amount.replaceAll(",", ""));
      const { year, day } = groups;
      const month = day && toMonthNumber(groups.month);
      const date = !day
        ? toLocalIsoDate(received)
        : year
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
        note: note ?? cleanParty(groups.party),
        bank,
        ...(transfer &&
          groups.party && { party: groups.party.replace(/\s+/g, " ").trim() }),
      });
      return "";
    });
  });

  const cancelled: string[] = [];
  IGNORED.forEach((regex) => {
    rest = rest.replace(regex, "");
  });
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
      .filter((line) => 
          MONEY.test(line) &&
          !ONE_TIME_CODE.test(line) &&
          !OFFER.test(line.replace(ARABIC_MARKS, "")),
      ),
  };
}
