import { useState } from "react";
import { Sheet } from "../../components/Sheet";
import { TransactionRow } from "../../components/TransactionRow";
import { useTransactions } from "../../context/transactions-context";
import { formatMoney, formatMonth } from "../../lib/format";
import { sumMoney } from "../../lib/money";
import type { Transaction } from "../../types";
import { getBanks } from "../banks/banks";
import { useMonthStart } from "../month-start/month-start-context";
import { MonthDates } from "../month-start/MonthDates";
import { getPeopleMonth, type ResolvedPerson } from "./people";
import { usePeople } from "./people-context";

/** One person's month, and the choices you can make about them. */
export function PersonSheet({
  person,
  month,
  onEdit,
  onClose,
}: {
  person: ResolvedPerson;
  month: string;
  onEdit: (transaction: Transaction) => void;
  onClose: () => void;
}) {
  const { transactions } = useTransactions();
  const { people, personOf, findByName, rename, setExcluded, join, split } =
    usePeople();
  const { startDay } = useMonthStart();
  /** What is typed in the name field, until it is saved. */
  const [draft, setDraft] = useState<string | null>(null);
  const name = draft ?? person.name;
  const [other, setOther] = useState("");

  const {
    sent = 0,
    received = 0,
    transactions: items = [],
  } = getPeopleMonth(transactions, personOf, month, startDay).find(
    (item) => item.person.id === person.id,
  ) ?? {};
  const manyBanks = getBanks(transactions).length > 0;
  const difference = sumMoney([received, -sent]);

  const others = people
    .filter(({ id }) => id !== person.id)
    .sort((a, b) => a.name.localeCompare(b.name));
  const selected = others.find(({ id }) => id === other);
  const maybe = person.maybe.flatMap((item) => findByName(item) ?? []);

  return (
    <Sheet title={<bdi>{person.name}</bdi>} onClose={onClose}>
      {maybe.length > 0 && (
        <div className="rounded-2xl bg-brand-soft p-4">
          <p>
            This name fits more than one person. Who is it? If it is somebody
            else, give them a name below.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {maybe.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => join(item, person)}
                className="btn btn-quiet max-w-full"
              >
                <bdi className="truncate">{item.name}</bdi>
              </button>
            ))}
          </div>
        </div>
      )}

      <section>
        <div className="mb-2">
          <h3 className="font-medium">{formatMonth(month)}</h3>
          <MonthDates month={month} />
        </div>
        <dl className="space-y-1 text-muted [&_dd]:text-ink [&>div]:flex [&>div]:justify-between [&>div]:gap-3">
          <div>
            <dt>You sent</dt>
            <dd>{formatMoney(sent)}</dd>
          </div>
          <div>
            <dt>You received</dt>
            <dd>{formatMoney(received)}</dd>
          </div>
          {sent > 0 && received > 0 && (
            <div>
              <dt>{difference < 0 ? "Went out overall" : "Came in overall"}</dt>
              <dd className="font-medium">
                {formatMoney(Math.abs(difference))}
              </dd>
            </div>
          )}
        </dl>
        <ul className="mt-2">
          {items.map((transaction) => (
            <TransactionRow
              key={transaction.id}
              transaction={transaction}
              showDate
              showBank={manyBanks}
              onEdit={onEdit}
            />
          ))}
        </ul>
      </section>

      <label className="flex min-h-11 items-center gap-3">
        <input
          type="checkbox"
          checked={person.excluded}
          onChange={(event) => setExcluded(person, event.target.checked)}
          className="size-5 shrink-0 accent-brand-fill"
        />
        <span>
          Don't count in my totals
          <span className="block text-sm text-muted">
            For example, your own other account. Applies to every month.
          </span>
        </span>
      </label>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          rename(person, name);
          setDraft(null);
        }}
        className="flex items-end gap-3"
      >
        <label className="field-label min-w-0 flex-1">
          Name
          <input
            dir="auto"
            autoComplete="off"
            value={name}
            onChange={(event) => setDraft(event.target.value)}
            className="field"
          />
        </label>
        <button
          type="submit"
          disabled={name.trim() === person.name}
          className="btn btn-quiet"
        >
          Rename
        </button>
      </form>

      <section>
        <h3 className="font-medium">Names from the bank</h3>
        <ul className="mt-1">
          {person.names.map((item) => (
            <li
              key={item}
              className="flex min-h-11 items-center justify-between gap-3"
            >
              <bdi className="min-w-0 break-words text-muted">{item}</bdi>
              {person.names.length > 1 && (
                <button
                  type="button"
                  aria-label={`Not the same person: ${item}`}
                  onClick={() => split(person, item)}
                  className="min-h-11 shrink-0 text-sm font-medium text-brand"
                >
                  Not the same person
                </button>
              )}
            </li>
          ))}
        </ul>
        {others.length > 0 && (
          <div className="mt-2 flex items-end gap-3">
            <label className="field-label min-w-0 flex-1">
              Same person as
              <select
                value={selected ? other : ""}
                onChange={(event) => setOther(event.target.value)}
                className="field"
              >
                <option value="">Choose someone</option>
                {others.map(({ id, name }) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              disabled={!selected}
              onClick={() => {
                if (selected) join(person, selected);
                setOther("");
              }}
              className="btn btn-quiet"
            >
              Join
            </button>
          </div>
        )}
      </section>
    </Sheet>
  );
}
