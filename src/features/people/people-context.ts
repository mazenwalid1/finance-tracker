import { createContext, useContext } from "react";
import type { Person, Transaction } from "../../types";
import type { ResolvedPerson } from "./people";

export type PeopleContextValue = {
  /** Choices made by hand. Everyone else is worked out from the names. */
  saved: Person[];
  people: ResolvedPerson[];
  findByName: (name: string) => ResolvedPerson | undefined;
  personOf: (transaction: Transaction) => ResolvedPerson | undefined;
  /** False for transfers with someone who is left out of the totals. */
  isCounted: (transaction: Transaction) => boolean;
  rename: (person: ResolvedPerson, name: string) => void;
  setExcluded: (person: ResolvedPerson, excluded: boolean) => void;
  /** Moves all names of `other` to `person`. */
  join: (person: ResolvedPerson, other: ResolvedPerson) => void;
  /** Makes one of the person's names a person of its own. */
  split: (person: ResolvedPerson, name: string) => void;
  /** Forgets every choice. */
  clear: () => void;
  /** Adds saved people whose names are not saved yet. */
  restore: (people: Person[]) => void;
  storageError: string | null;
  canResetStorage: boolean;
  clearUnreadableStorage: () => void;
};

export const PeopleContext = createContext<PeopleContextValue | null>(null);

export function usePeople() {
  const context = useContext(PeopleContext);
  if (!context) {
    throw new Error("usePeople must be used inside PeopleProvider");
  }
  return context;
}
