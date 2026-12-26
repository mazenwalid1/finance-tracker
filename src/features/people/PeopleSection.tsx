import { useState } from "react";
import { Section } from "../../components/Section";
import { StorageAlert } from "../../components/StorageAlert";
import { useTransactions } from "../../context/transactions-context";
import { formatMoney } from "../../lib/format";
import { sumMoney } from "../../lib/money";
import { useMonthStart } from "../month-start/month-start-context";
import { getPeopleMonth, type PersonMonth } from "./people";
import { usePeople } from "./people-context";

const SHOWN = 3;

function PeopleList({
  title,
  items,
  kind,
  onPerson,
}: {
  title: string;
  items: PersonMonth[];
  kind: "sent" | "received";
  onPerson: (name: string) => void;
}) {
  const [all, setAll] = useState(false);
  const list = items
    .filter((item) => item[kind] > 0)
    .sort((a, b) => b[kind] - a[kind]);
  const type = kind === "sent" ? "expense" : "income";

  return (
    <div>
      <h3 className="flex justify-between gap-3 border-b border-line pb-2 font-medium">
        {title}
        <span className={kind === "received" ? "text-income-ink" : ""}>
          {formatMoney(sumMoney(list.map((item) => item[kind])))}
        </span>
      </h3>
      {list.length === 0 && (
        <p className="py-4 text-muted">Nobody in this month.</p>
      )}
      <ul className="pt-1">
        {(all ? list : list.slice(0, SHOWN)).map((item) => {
          const { person, transactions } = item;
          const count = transactions.filter((t) => t.type === type).length;
          return (
            <li key={person.id}>
              <button
                type="button"
                onClick={() => onPerson(person.names[0])}
                className="-mx-2 flex min-h-14 w-[calc(100%+1rem)] items-center gap-3 rounded-xl px-2 text-left hover:bg-sunk"
              >
                <span className="min-w-0 flex-1">
                  <bdi className="block truncate font-medium">
                    {person.name}
                  </bdi>
                  <span className="block truncate text-sm text-faint">
                    {count} {count === 1 ? "transfer" : "transfers"}
                    {person.excluded && " · Not counted"}
                    {person.maybe.length > 0 && " · Who is this?"}
                  </span>
                </span>
                <span className="shrink-0">{formatMoney(item[kind])}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {list.length > SHOWN && (
        <button
          type="button"
          onClick={() => setAll(!all)}
          className="min-h-11 font-medium text-brand"
        >
          {all ? "Show fewer" : `Show all ${list.length}`}
        </button>
      )}
    </div>
  );
}

/** Who you sent money to and got money from. Hidden without any transfers. */
export function PeopleSection({
  month,
  onPerson,
}: {
  month: string;
  /** Gets one of the person's names. */
  onPerson: (name: string) => void;
}) {
  const { transactions } = useTransactions();
  const {
    people,
    personOf,
    storageError,
    canResetStorage,
    clearUnreadableStorage,
  } = usePeople();
  const { startDay } = useMonthStart();
  if (people.length === 0) return null;
  const items = getPeopleMonth(transactions, personOf, month, startDay);

  return (
    <Section title="People">
      {storageError && (
        <div className="mb-4">
          <StorageAlert
            message={storageError}
            onReset={canResetStorage ? clearUnreadableStorage : undefined}
          />
        </div>
      )}
      {items.length === 0 ? (
        <p className="text-muted">No bank transfers in this month.</p>
      ) : (
        <div className="space-y-6">
          <PeopleList
            title="Sent to"
            kind="sent"
            items={items}
            onPerson={onPerson}
          />
          <PeopleList
            title="Received from"
            kind="received"
            items={items}
            onPerson={onPerson}
          />
        </div>
      )}
    </Section>
  );
}
