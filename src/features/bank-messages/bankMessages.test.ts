import { describe, expect, it } from "vitest";
import { parseBankMessages } from "./parseBankMessages";
import { suggestCategory } from "./suggestCategory";

// Real formats with invented names, numbers and amounts.
const purchase =
  "Thank you for using BM card ***0000 now Debited by 1,250.75 EGP at SAMPLE CINEMA 2 on 05/03/2026 ,available now EGP 900.10 For more account info join  https://example.com/online";
const transfer =
  "تم إضافة تحويل لحظي لحسابكم رقم xxx0000 بمبلغ 300 جم من اسم للتجربة رقم مرجعي 100000000001 يوم 2026-03-04 الساعه 14:48 للمزيد اتصل علي 19888";
const sent =
  "تم تنفيذ تحويل لحظي من حسابكم رقم xxx0000 بمبلغ 140 جم إلى SAMPLE A**** رقم مرجعي 200000000001 يوم 2026-03-10 الساعه 23:59 للمزيد اتصل ب 19888";
const cancellation =
  "تم إلغاء تحويل مبلغ من حساب رقم xxx0000 بمبلغ 140 جم رقم مرجعي 200000000001 يوم 2026-03-10 الساعه 23:59 من خلال شبكة التحويل اللحظي للمزيد اتصل علي 19888";
const code =
  "عميلنا العزيز، برجاء عدم الافصاح عن الكود OTP: 00000 الصالح لمره واحدة لإتمام معاملة الدفع بمبلغ EGP 1250.75 من SAMPLE CINEMA 2 بطاقة رقم xxxx-xxxx-xxxx-0000";
const offer =
  "عميل BM Youth، يمكنك الآن الاستمتاع بعروض وخصومات\nحمّل التطبيق الآن: https://example.com/app\nتُطبق الشروط والأحكام.";

describe("parseBankMessages", () => {
  it("reads a card purchase, not the available balance", () => {
    expect(parseBankMessages(purchase)).toMatchObject({
      found: [
        {
          type: "expense",
          amount: 1250.75,
          date: "2026-03-05",
          note: "SAMPLE CINEMA 2",
        },
      ],
      unread: [],
    });
  });

  it("reads an ATM withdrawal", () => {
    const { found, unread } = parseBankMessages(
      "Thank you for using BM Card ***0000  now debited by  500.00 EGP on ABC-ATM0001      ABC-ATM0001 on 06/03/2026, available now EGP 900.10.For more account info join https://example.com/online",
    );
    expect(found).toMatchObject([
      { type: "expense", amount: 500, date: "2026-03-06", note: "ABC-ATM0001" },
    ]);
    expect(unread).toEqual([]);
    expect(suggestCategory(found[0], [])).toBe("Cash");
  });

  it("reads an incoming transfer", () => {
    expect(parseBankMessages(transfer)).toMatchObject({
      found: [
        {
          type: "income",
          amount: 300,
          date: "2026-03-04",
          note: "اسم للتجربة",
        },
      ],
      unread: [],
    });
  });

  it("reads a sent transfer", () => {
    const { found, unread } = parseBankMessages(sent);
    expect(found).toMatchObject([
      { type: "expense", amount: 140, date: "2026-03-10", note: "SAMPLE A" },
    ]);
    expect(unread).toEqual([]);
    expect(suggestCategory(found[0], [])).toBe("Transfers");
  });

  it("names a sent transfer when the bank hides the whole name", () => {
    const hidden = sent.replace("SAMPLE A****", "***** *** ****");
    expect(parseBankMessages(hidden).found[0].note).toBe("Instant transfer");
  });

  it("drops a sent transfer that was cancelled", () => {
    const other = sent.replace("200000000001", "200000000002");
    const result = parseBankMessages(`${sent}\n${cancellation}\n${other}`);
    expect(result.found).toHaveLength(1);
    expect(result.found[0].id).toBe(parseBankMessages(other).found[0].id);
    expect(result.cancelled).toEqual([parseBankMessages(sent).found[0].id]);
    expect(result.unread).toEqual([]);
  });

  it("ignores one-time codes and offers", () => {
    expect(parseBankMessages(`${code}\n${offer}`)).toEqual({
      found: [],
      cancelled: [],
      unread: [],
    });
  });

  it("reads a copied chat with mixed messages", () => {
    const chat = [transfer, code, purchase, offer]
      .map((text) => `[12:32 am, 06/03/2026] Someone: ${text}`)
      .join("\n");
    const { found, unread } = parseBankMessages(chat);
    expect(found.map((item) => item.amount)).toEqual([1250.75, 300]);
    expect(unread).toEqual([]);
  });

  it("gives a repeated message one entry, but not two equal purchases", () => {
    const second = purchase.replace("900.10", "100.00");
    expect(parseBankMessages(`${purchase}\n${purchase}`).found).toHaveLength(1);
    expect(parseBankMessages(`${purchase}\n${second}`).found).toHaveLength(2);
  });

  it("reads Arabic digits", () => {
    const arabic = transfer.replace("300", "٣٠٠٫٥");
    expect(parseBankMessages(arabic).found[0].amount).toBe(300.5);
  });

  it.each([
    purchase.replace("EGP at", "USD at"),
    purchase.replace("05/03/2026", "45/03/2026"),
    "تم خصم 100 جم من حسابكم",
  ])("reports what it cannot read: %s", (text) => {
    expect(parseBankMessages(text)).toEqual({
      found: [],
      cancelled: [],
      unread: [text],
    });
  });
});

describe("Al Ahly messages", () => {
  const bought =
    "تم خصم EGP 1,710.5 من بطاقة المدفوعة مقدما رقم 0000 عند GEIDEA*SAMPLE REST يوم 05/03/26 الساعه 19:21 المتاح 900.10EGP للمزيد إتصل ب ١٩٦٢٣";
  const received =
    "تم إضافة تحويل لحظي لبطاقتكم مسبقة الدفع بمبلغ 60.00 جم من اسم للتجربة رقم مرجعي 300000000001 يوم 24-12 الساعة 19:30 للمزيد اتصل بـ 19623";
  const sentOut =
    "تم تنفيذ تحويل لحظي من بطاقتكم مسبقة الدفع بمبلغ 180.00 جم إلى Sample A******* B**** رقم مرجعي 400000000001 يوم 18-12 الساعة 15:50 للمزيد اتصل بـ 19623";
  const secret =
    "هذا الكود سري 000000. يرجى عدم مشاركته مع أي شخص آخر، وهو مخصص لعملية الشراء التي تقوم بها الآن بمبلغ EGP 265.00 عند التاجر SAMPLE APP في 12:06 09.12.2026 بالبطاقة رقم 0000.";

  it("reads a purchase and both kinds of transfer", () => {
    const chat = [bought, received, secret, sentOut].join("\n");
    const { found, unread } = parseBankMessages(chat, new Date(2026, 11, 26));
    expect(found).toMatchObject([
      { bank: "Al Ahly", type: "income", amount: 60, date: "2026-12-24", note: "اسم للتجربة" },
      { type: "expense", amount: 180, date: "2026-12-18", note: "Sample A B" },
      { type: "expense", amount: 1710.5, date: "2026-03-05", note: "SAMPLE REST" },
    ]);
    expect(unread).toEqual([]);
    expect(found.map((item) => suggestCategory(item, []))).toEqual([
      "Transfers",
      "Transfers",
      "Food",
    ]);
  });

  it("keeps equal purchases on one day apart", () => {
    const later = bought.replace("19:21", "20:05");
    expect(parseBankMessages(`${bought}\n${later}`).found).toHaveLength(2);
  });

  it("takes the year from when the message was received", () => {
    const read = (day: string, date: Date) =>
      parseBankMessages(received.replace("24-12", day), date).found[0];
    const inJanuary = read("31-12", new Date(2027, 0, 1));
    expect(inJanuary.date).toBe("2026-12-31");
    expect(read("01-01", new Date(2027, 0, 1)).date).toBe("2027-01-01");
    expect(read("29-02", new Date(2027, 0, 1)).date).toBe("2024-02-29");
    // Pasting it later must not add it again.
    expect(read("31-12", new Date(2027, 5, 1)).id).toBe(inJanuary.id);
  });

  it("reports an impossible date and another currency", () => {
    const wrong = received.replace("24-12", "45-12");
    const foreign = bought.replace("EGP 1,710.5", "USD 20");
    expect(parseBankMessages(`${wrong}\n${foreign}`)).toMatchObject({
      found: [],
      unread: [wrong, foreign.replace("١٩٦٢٣", "19623")],
    });
  });
});

describe("Arab Bank messages", () => {
  const day = new Date(2026, 11, 20, 23, 30);
  const card =
    "A Trx using Card XXXX0000 from Uber for EGP 1,075.50 on 09-Dec-2026 at 22:05 GMT+2. Available balance is EGP 90000.10.";
  const refund =
    "تم عكس حركة بمبلغ 75.50 جنيه مصري من Uber بتاريخ  10-ديسمبر-2026 لبطاقتك #    0000، الرصيد المتوفر 90,075.60 جنيه";
  const atm = "EG\n 2000.00 سحب صراف من حسابكم 000*0000 .  الرصيد 150.25";
  const atmCancelled =
    "EG\n EGP 2000.00 قيد لحساب 000*0000 \nإلغاء سحب صراف. نعتذر عن اي ازعاج.";
  const bought =
    "EG\nشراء بمبلغ EGP 60.00 من حساب 000*0000 .الرصيد المتوفر 1500.00 .";
  const salary =
    "EG\n قيد راتب بمبلغ EGP 10000.00 لحساب 000*0000 بتاريخ 01/12/2026 .";
  const received =
    "EG\nتم اضافة تحويل لحظي بمبلغ 300.00 الى حسابك 000*0000 من SAMPLE FRIEND NAME في 05/12/2026 14:30 رقم مرجعي 500000000001 .  الرصيد المتوفر 1800.0 للمزيد 00000";
  const sentOut =
    "EG\n تم تنفيذ تحويل لحظي بمبلغ EGP 250.00 بتاريخ 04/12/2026 10:15. من حسابك 000*0000 الى sample b**** a**** . رقم مرجعي500000000002. الرصيد المتوفر EGP 1250.00 للمزيد 00000.";
  const statement =
    "تم اصدار كشف حساب البطاقة رقم #0000، الرصيد المستخدم 5000.00 جنيه مصري ، و الحد الادنى للسداد 250.00 جنيه مصري .";

  it.each([
    [card, "expense", 1075.5, "2026-12-09", "Uber", "Transport"],
    [refund, "income", 75.5, "2026-12-10", "Uber", "Transport"],
    [atm, "expense", 2000, "2026-12-20", "ATM withdrawal", "Cash"],
    [atmCancelled, "income", 2000, "2026-12-20", "ATM withdrawal cancelled", "Cash"],
    [bought, "expense", 60, "2026-12-20", "Card purchase", "Other"],
    [salary, "income", 10000, "2026-12-01", "Salary", "Salary"],
    [received, "income", 300, "2026-12-05", "SAMPLE FRIEND NAME", "Transfers"],
    [sentOut, "expense", 250, "2026-12-04", "sample b a", "Transfers"],
  ])("reads %s", (text, type, amount, date, note, category) => {
    const { found, unread } = parseBankMessages(text, day);
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({
      type, amount, date, note, bank: "Arab Bank",
    });
    expect(suggestCategory(found[0], [])).toBe(category);
    expect(unread).toEqual([]);
  });

  it("reads them all from one copied chat", () => {
    const chat = [
      card, refund, atm, atmCancelled, bought, salary, received, sentOut, statement,
    ].join("\n");
    const { found, unread } = parseBankMessages(chat, day);
    expect(found).toHaveLength(8);
    expect(unread).toEqual([]);
  });

  it("reports foreign money without mixing it into the next message", () => {
    const foreign = card.replace("EGP 1,075.50", "USD 20.00");
    const foreignSalary = salary.replace("EGP", "USD");
    const { found, unread } = parseBankMessages(
      [foreign, card, foreignSalary].join("\n"),
      day,
    );
    expect(found).toMatchObject([{ amount: 1075.5, note: "Uber" }]);
    expect(unread).toHaveLength(2);
  });

  it("reads every month name", () => {
    const months = (text: string, names: string[]) =>
      names.map(
        (name) =>
          parseBankMessages(text.replace(/Dec|ديسمبر/, name)).found[0]?.date.slice(5, 7),
      );
    const all = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, "0"));
    expect(
      months(card, "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ")),
    ).toEqual(all);
    expect(
      months(
        refund,
        "يناير فبراير مارس أبريل مايو يونيو يوليو أغسطس سبتمبر أكتوبر نوفمبر ديسمبر".split(" "),
      ),
    ).toEqual(all);
    expect(months(card, ["Abc"])).toEqual([undefined]);
  });

  it("does not learn a category from shops without a name", () => {
    const [item] = parseBankMessages(bought, day).found;
    const saved = { ...item, id: "saved", category: "Food" };
    expect(suggestCategory(item, [saved])).toBe("Other");
  });
});

describe("CIB messages", () => {
  const day = new Date(2026, 11, 20, 23, 30);
  const bought =
    "تم خصم مبلغ  EGP 1,120.50 من بطاقة الخصم المباشر المنتهية بـ **0000 عند SAMPLE CAFE AND BAKERY في 09/12/26 22:05 ، الرصيد المتاح 9000.10 EGP";
  const atm =
    "تم سحب مبلغ  EGP 2000.00  من بطاقة الخصم المباشر المنتهية بـ **0000 من SAMPLE BRANCH 00O في 08/12/26 12:00 ، الرصيد المتاح EGP 7000.10";
  const refund =
    "تم اضافة المعاملة من Uber بقيمة 45.50 EGP إلى بطاقتك المنتهية بـ **0000 . الرصيد المتاح EGP 7045.60";
  const shopRefund =
    "تم اضافة المعاملة الخاصة بـ SAMPLE SHOP S 00 على بطاقتكم المنتهية بـ 0000 بقيمة EGP 300.00 بتاريخ 07-12-2026";
  const sentOut =
    "يرجى العلم انه تم تنفيذ تحويل لحظي بمبلغ 250.00 جم من حسابك المنتهي بـ ********0000 برقم مرجعي 0a0b0c0d بتاريخ 06-12-2026 10:15 للمزيد، برجاء الاتصال بـ 00000";
  const received =
    "يرجى العلم انه تم تنفيذ تحويل لحظي بمبلغ 300.00 جم إلى حسابك المنتهي بـ ********0000 من SAMPLE FRIEND NAME برقم مرجعي a0b0c0d1 بتاريخ 05-12-2026 14:30 للمزيد، برجاء الاتصال بـ 00000";
  const olderSent =
    "يرجى العلم أنه تم خصم مبلغ EGP 75.00 من حساب ********0000 عبر شبكة المدفوعات اللحظية (IPN) من SAMPLE OWNER NAME بتاريخ 04-12-2026 09:00 إلى SAMPLE PERSON برقم مرجعي ABC0D1 للمزيد، يرجي الاتصال بـ 00000.";
  const company =
    "عميلنا العزيز لقد تم تحويل مبلغ EGP9000.00 على حسابكم لدينا من SAMPLE COMPANY";
  const declined =
    "تم رفض المعاملة على بطاقتك المنتهية بـ **0000 من SAMPLE SHOP بقيمة 500.00 EGP لعدم كفاية الرصيد. الرصيد المتاح 10.00 EGP";
  const offer =
    "اشتري الآن من CIB بقيمة 1000 جنيه عند التاجر. تُطبَّق الشروط والأحكام. رقم ت.ض. 000-000-000";

  it.each([
    [bought, "expense", 1120.5, "2026-12-09", "SAMPLE CAFE AND BAKERY", "Food"],
    [atm, "expense", 2000, "2026-12-08", "ATM withdrawal", "Cash"],
    [refund, "income", 45.5, "2026-12-20", "Uber", "Transport"],
    [shopRefund, "income", 300, "2026-12-07", "SAMPLE SHOP S 00", "Other"],
    [sentOut, "expense", 250, "2026-12-06", "Instant transfer", "Transfers"],
    [received, "income", 300, "2026-12-05", "SAMPLE FRIEND NAME", "Transfers"],
    [olderSent, "expense", 75, "2026-12-04", "SAMPLE PERSON", "Transfers"],
    [company, "income", 9000, "2026-12-20", "SAMPLE COMPANY", "Transfers"],
  ])("reads %s", (text, type, amount, date, note, category) => {
    const { found, unread } = parseBankMessages(text, day);
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ type, amount, date, note, bank: "CIB" });
    expect(suggestCategory(found[0], [])).toBe(category);
    expect(unread).toEqual([]);
  });

  it("reads them all from one copied chat, without declined ones and offers", () => {
    const chat = [
      company, declined, bought, atm, refund, declined, shopRefund, sentOut,
      offer, received, olderSent,
    ];
    for (const list of [chat, [...chat].reverse()]) {
      const { found, unread } = parseBankMessages(list.join("\n"), day);
      expect(found).toHaveLength(8);
      expect(unread).toEqual([]);
    }
  });

  it("keeps equal transfers with different references apart", () => {
    const second = sentOut.replace("0a0b0c0d", "0a0b0c0e");
    expect(parseBankMessages(`${sentOut}\n${second}`).found).toHaveLength(2);
  });

  it("reports foreign money without mixing it into the next message", () => {
    const foreign = refund.replace("45.50 EGP", "20.00 USD");
    const { found, unread } = parseBankMessages(`${foreign}\n${refund}`, day);
    expect(found).toMatchObject([{ amount: 45.5, note: "Uber" }]);
    expect(unread).toEqual([foreign]);
  });
});

describe("suggestCategory", () => {
  const [item] = parseBankMessages(purchase).found;

  it("guesses from the shop name", () => {
    expect(suggestCategory(item, [])).toBe("Entertainment");
    expect(suggestCategory({ ...item, note: "Unknown" }, [])).toBe("Other");
  });

  it("prefers the last category used for the shop", () => {
    const past = { ...item, id: "x", category: "Fun" };
    expect(suggestCategory(item, [past])).toBe("Fun");
  });
});
