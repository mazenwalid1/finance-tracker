import { useMemo, type ReactNode } from "react";
import { useTransactions } from "../../context/transactions-context";
import { useStoredState } from "../../hooks/useStoredState";
import type { Person, Transaction } from "../../types";
import {
  getMissingPeople,
  getParty,
  isPersonList,
  nameKey,
  resolvePeople,
  savePerson,
  type ResolvedPerson,
} from "./people";
import { PeopleContext } from "./people-context";

const NO_PEOPLE: Person[] = [];

export function PeopleProvider({ children }: { children: ReactNode }) {
  const { transactions } = useTransactions();
  const {
    value: saved,
    setValue: setSaved,
    storageError,
    canResetStorage,
    clearUnreadableStorage,
  } = useStoredState<Person[]>("people", NO_PEOPLE, isPersonList);

  const { people, findByName } = useMemo(
    () => resolvePeople(transactions, saved),
    [transactions, saved],
  );

  const personOf = (transaction: Transaction) => {
    const party = getParty(transaction);
    return party ? findByName(party) : undefined;
  };

  /** What is saved for a person, with a lasting id. */
  const toSaved = ({ id, names, excluded }: ResolvedPerson): Person => {
    const known = saved.find((person) => person.id === id);
    return {
      id: known?.id ?? crypto.randomUUID(),
      name: known?.name,
      names,
      excluded,
    };
  };
  const save = (person: Person) =>
    setSaved((prev) => savePerson(prev, person));

  return (
    <PeopleContext.Provider
      value={{
        saved,
        people,
        findByName,
        personOf,
        isCounted: (transaction) => !personOf(transaction)?.excluded,
        rename: (person, name) =>
          save({ ...toSaved(person), name: name.trim() || undefined }),
        setExcluded: (person, excluded) =>
          save({ ...toSaved(person), excluded }),
        join: (person, other) =>
          save({
            ...toSaved(person),
            name: person.name,
            names: [...person.names, ...other.names],
          }),
        split: (person, name) => {
          const rest = person.names.filter(
            (item) => nameKey(item) !== nameKey(name),
          );
          save({ ...toSaved(person), names: rest });
          save({
            id: crypto.randomUUID(),
            names: [name],
            excluded: person.excluded,
          });
        },
        clear: () => setSaved(NO_PEOPLE),
        restore: (incoming) =>
          setSaved((prev) => [...prev, ...getMissingPeople(prev, incoming)]),
        storageError,
        canResetStorage,
        clearUnreadableStorage,
      }}
    >
      {children}
    </PeopleContext.Provider>
  );
}
