import type { BankSms } from "./useBankSms";

/** Bank messages that mention money but match no known format. */
export function UnreadBankSms({ bankSms }: { bankSms: BankSms }) {
  if (bankSms.unread.length === 0) return null;

  return (
    <section className="mb-6 rounded-2xl bg-expense-soft p-4">
      <h2 className="font-medium">Messages to check</h2>
      <p className="mt-1 text-sm text-muted">
        These mention money but could not be read. Add them by hand if needed.
      </p>
      <ul className="mt-2 divide-y divide-line-strong/40">
        {bankSms.unread.map((sms) => (
          <li key={`${sms.date}-${sms.text}`} className="py-3">
            <p dir="auto" className="text-sm break-words whitespace-pre-line">
              {sms.text}
            </p>
            <button
              type="button"
              onClick={() => bankSms.dismiss(sms)}
              className="btn btn-quiet mt-2"
            >
              Done
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
