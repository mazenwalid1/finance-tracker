import { ChevronRight } from "lucide-react";
import { Section } from "../../components/Section";
import { formatMoney } from "../../lib/format";
import type { Transaction } from "../../types";
import { useMonthStart } from "../month-start/month-start-context";
import { bankLabel, getBankMonths, getBanks } from "./banks";

/** Each bank's month. Hidden unless you have more than one bank. */
export function BanksSection({
  transactions,
  month,
  onBank,
}: {
  /** Only the ones that count in the totals. */
  transactions: Transaction[];
  month: string;
  onBank: (bank: string) => void;
}) {
  const { startDay } = useMonthStart();
  if (getBanks(transactions).length === 0) return null;
  const banks = getBankMonths(transactions, month, startDay);

  return (
    <Section title="Banks">
      {banks.length === 0 ? (
        <p className="text-muted">Nothing in this month.</p>
      ) : (
        <ul className="divide-y divide-line">
          {banks.map(({ bank, income, expenses }) => (
            <li key={bank}>
              <button
                type="button"
                onClick={() => onBank(bank)}
                className="-mx-2 flex w-[calc(100%+1rem)] items-center gap-3 rounded-xl px-2 py-3 text-left hover:bg-sunk"
              >
                <span className="min-w-0 flex-1">
                  <bdi className="block truncate font-medium">
                    {bankLabel(bank)}
                  </bdi>
                  <span className="mt-1 grid grid-cols-2 gap-3">
                    <span className="min-w-0">
                      <span className="block text-sm text-faint">Came in</span>
                      <span className="block truncate text-income-ink">
                        {formatMoney(income)}
                      </span>
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm text-faint">Spent</span>
                      <span className="block truncate">
                        {formatMoney(expenses)}
                      </span>
                    </span>
                  </span>
                </span>
                <ChevronRight
                  size={20}
                  aria-hidden="true"
                  className="shrink-0 text-faint"
                />
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-2 text-sm text-muted">
        Moving money between your own banks? Open your own name under People and
        choose "Don't count in my totals".
      </p>
    </Section>
  );
}
