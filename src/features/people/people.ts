import { sumMoney } from "../../lib/money";
import { getMonthOf } from "../../lib/months";
import type { Person, Transaction } from "../../types";
import {
  cleanParty,
  HIDDEN_NAME,
  TRANSFER_ID,
} from "../bank-messages/parseBankMessages";

/** Someone you sent money to or got money from. */
export type ResolvedPerson = {
  /** The saved id, or one made from the name until something is changed. */
  id: string;
  name: string;
  /** Every way the bank writes this name. */
  names: string[];
  excluded: boolean;
  /** One name of each person this could also be. Only you can tell. */
  maybe: string[];
};

const HIDDEN = "*";

/** The same name always gives the same key. Fully hidden names share one. */
export const nameKey = (name: string) =>
  /\p{L}/u.test(name)
    ? name.trim().replace(/\s+/g, " ").toLocaleLowerCase()
    : HIDDEN;

const isMasked = (key: string) => key.includes("*") && key !== HIDDEN;

export const isBankTransfer = ({ id, type, party }: Transaction) =>
  party !== undefined ||
  id.startsWith(TRANSFER_ID) ||
  (type === "income" && id.startsWith("sms-"));

/** The other person's name as the bank wrote it. */
export const getParty = (transaction: Transaction) => {
  if (!isBankTransfer(transaction)) return undefined;
  // Saved before the app kept these names. The note is the closest thing.
  const name = transaction.party ?? transaction.note?.trim();
  return !name || name === HIDDEN_NAME ? HIDDEN : name;
};

/** Each star hides exactly one letter: "SARA A**" fits "SARA ALI". */
export const fitsName = (masked: string, full: string) => {
  const letters = [...full];
  const pattern = [...masked];
  return (
    letters.length === pattern.length &&
    pattern.every((char, index) =>
      char === "*" ? letters[index] !== " " : char === letters[index],
    )
  );
};

/** Groups names into people. Saved choices always win over a guess. */
export function resolvePeople(transactions: Transaction[], saved: Person[]) {
  const written = new Map<string, string>();
  const addName = (name: string) => {
    const key = nameKey(name);
    if (!written.has(key)) written.set(key, name);
  };
  saved.forEach((person) => person.names.forEach(addName));
  transactions.forEach((transaction) => {
    const party = getParty(transaction);
    if (party) addName(party);
  });

  /** From a name's key to the id of its person. */
  const owners = new Map<string, string>();
  saved.forEach(({ id, names }) =>
    names.forEach((name) => owners.set(nameKey(name), id)),
  );

  const keys = [...written.keys()];
  const full = keys.filter((key) => !key.includes("*"));
  const fits = new Map(
    keys
      .filter(isMasked)
      .map((key) => [key, full.filter((name) => fitsName(key, name))]),
  );

  full.forEach((name) => {
    const group = [
      name,
      ...[...fits]
        .filter(([, names]) => names.length === 1 && names[0] === name)
        .map(([key]) => key),
    ];
    const known = new Set(
      group.flatMap((key) => owners.get(key) ?? []),
    );
    // Two saved people share this name, so it was split on purpose.
    if (known.size > 1) return;
    const [id = `name:${name}`] = known;
    group.forEach((key) => owners.set(key, id));
  });

  const people = new Map<string, ResolvedPerson>();
  const choices = new Map(saved.map((person) => [person.id, person]));
  keys.forEach((key) => {
    const id = owners.get(key) ?? `name:${key}`;
    owners.set(key, id);
    const person = people.get(id) ?? {
      id,
      name: "",
      names: [],
      excluded: choices.get(id)?.excluded ?? false,
      maybe: [],
    };
    person.names.push(written.get(key)!);
    people.set(id, person);
  });
  people.forEach((person) => {
    const best = person.names.find((name) => !name.includes("*"));
    person.name =
      choices.get(person.id)?.name ||
      (nameKey(person.names[0]) === HIDDEN
        ? "Name hidden"
        : cleanParty(best ?? person.names[0]));
    // Nothing to ask once you have made a choice for this person.
    if (choices.has(person.id)) return;
    const others = person.names.flatMap((name) => fits.get(nameKey(name)) ?? []);
    const seen = new Set([person.id]);
    others.forEach((key) => {
      const other = owners.get(key)!;
      if (!seen.has(other)) person.maybe.push(written.get(key)!);
      seen.add(other);
    });
  });

  return {
    people: [...people.values()],
    /** Finds a person by any of their names. */
    findByName: (name: string) => {
      const id = owners.get(nameKey(name));
      return id === undefined ? undefined : people.get(id);
    },
  };
}

export type PersonMonth = {
  person: ResolvedPerson;
  sent: number;
  received: number;
  /** Newest first. */
  transactions: Transaction[];
};

/** What went to and came from each person in one month. */
export function getPeopleMonth(
  transactions: Transaction[],
  personOf: (transaction: Transaction) => ResolvedPerson | undefined,
  month: string,
  startDay = 1,
): PersonMonth[] {
  const groups = new Map<ResolvedPerson, Transaction[]>();
  transactions.forEach((transaction) => {
    if (getMonthOf(transaction.date, startDay) !== month) return;
    const person = personOf(transaction);
    if (!person) return;
    const group = groups.get(person);
    if (group) group.push(transaction);
    else groups.set(person, [transaction]);
  });
  return [...groups].map(([person, items]) => {
    const total = (type: Transaction["type"]) =>
      sumMoney(
        items.filter((item) => item.type === type).map((item) => item.amount),
      );
    return {
      person,
      sent: total("expense"),
      received: total("income"),
      transactions: items.sort((a, b) => b.date.localeCompare(a.date)),
    };
  });
}

/** Saves one person's choices. Their names leave any other person. */
export const savePerson = (saved: Person[], person: Person): Person[] => {
  const taken = new Set(person.names.map(nameKey));
  return [
    ...saved
      .filter(({ id }) => id !== person.id)
      .map((other) => ({
        ...other,
        names: other.names.filter((name) => !taken.has(nameKey(name))),
      }))
      .filter(({ names }) => names.length > 0),
    person,
  ];
};

/** Incoming people whose names are not already saved. */
export const getMissingPeople = (existing: Person[], incoming: Person[]) => {
  const names = new Set(
    existing.flatMap((person) => person.names.map(nameKey)),
  );
  const ids = new Set(existing.map(({ id }) => id));
  return incoming.filter(
    (person) =>
      !ids.has(person.id) &&
      !person.names.some((name) => names.has(nameKey(name))),
  );
};

export const isPersonList = (value: unknown): value is Person[] =>
  Array.isArray(value) &&
  value.every((item) => {
    if (typeof item !== "object" || item === null) return false;
    const { id, name, names, excluded } = item as Record<string, unknown>;
    return (
      typeof id === "string" &&
      (name === undefined || typeof name === "string") &&
      (excluded === undefined || typeof excluded === "boolean") &&
      Array.isArray(names) &&
      names.length > 0 &&
      names.every((other) => typeof other === "string")
    );
  });
