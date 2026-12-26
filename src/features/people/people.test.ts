import { describe, expect, it } from "vitest";
import type { Person, Transaction } from "../../types";
import {
  fitsName,
  getMissingPeople,
  getParty,
  getPeopleMonth,
  resolvePeople,
  savePerson,
} from "./people";

let id = 0;
const transfer = (
  party: string,
  amount = 10,
  type: Transaction["type"] = "expense",
  date = "2026-03-05",
): Transaction => ({
  id: String(id++),
  type,
  amount,
  category: "Transfers",
  date,
  party,
});

const group = (names: string[], saved: Person[] = []) =>
  resolvePeople(
    names.map((name) => transfer(name)),
    saved,
  ).people.map((person) => person.names);

describe("fitsName", () => {
  it.each([
    ["sara a**", "sara ali", true],
    ["sara a**", "sara ahmed", false],
    ["sara a****", "sara ahmed", true],
    ["مريم ا** ن***", "مريم امل نبيل", true],
    ["مريم ا** ن***", "مريم امل نور", false],
    ["sara a****", "sara a b c", false],
  ])("%s, %s: %s", (masked, full, fits) => {
    expect(fitsName(masked, full)).toBe(fits);
  });
});

describe("resolvePeople", () => {
  it("joins a hidden name with the one full name it fits", () => {
    expect(
      group(["SARA A**", "Sara  Ali", "SARA A****", "OMAR B***"]),
    ).toEqual([["SARA A**", "Sara  Ali"], ["SARA A****"], ["OMAR B***"]]);
  });

  it("asks when a hidden name fits two people", () => {
    const { people, findByName } = resolvePeople(
      ["SARA A**", "SARA ALI", "SARA AMR"].map((name) => transfer(name)),
      [],
    );
    expect(people).toHaveLength(3);
    expect(findByName("SARA A**")!.maybe).toEqual(["SARA ALI", "SARA AMR"]);
  });

  it("keeps a choice when another fitting name appears later", () => {
    const saved = [{ id: "p", names: ["SARA A**", "SARA ALI"] }];
    expect(group(["SARA A**", "SARA ALI", "SARA AMR"], saved)).toEqual([
      ["SARA A**", "SARA ALI"],
      ["SARA AMR"],
    ]);
  });

  it("adds a full name to a person saved before it was known", () => {
    const { people } = resolvePeople(
      [transfer("SARA ALI")],
      [{ id: "p", name: "My sister", names: ["SARA A**"], excluded: true }],
    );
    expect(people).toMatchObject([
      { id: "p", name: "My sister", names: ["SARA A**", "SARA ALI"], excluded: true },
    ]);
  });

  it("does not join names again after they were split", () => {
    const saved = [
      { id: "a", names: ["SARA A**"] },
      { id: "b", names: ["SARA ALI"] },
    ];
    expect(group(["SARA A**", "SARA ALI"], saved)).toHaveLength(2);
  });

  it("keeps fully hidden names together and never guesses who they are", () => {
    const { people } = resolvePeople(
      [transfer("*** ***"), transfer("**** ****"), transfer("SARA ALI")],
      [],
    );
    expect(people).toMatchObject([
      { name: "Name hidden", maybe: [] },
      { name: "SARA ALI" },
    ]);
  });
});

it("uses the note for old transfers, but not for other transactions", () => {
  const old = { ...transfer("x"), party: undefined, note: "SARA A" };
  expect(getParty({ ...old, id: "transfer-sms-1" })).toBe("SARA A");
  expect(getParty({ ...old, id: "sms-1", type: "income" })).toBe("SARA A");
  expect(getParty({ ...old, id: "sms-1" })).toBeUndefined();
});

it("adds up one month for each person", () => {
  const transactions = [
    transfer("SARA A**", 100.1),
    transfer("SARA A**", 50.2),
    transfer("SARA ALI", 40, "income"),
    transfer("SARA A**", 999, "expense", "2026-02-28"),
  ];
  const { findByName } = resolvePeople(transactions, []);
  expect(
    getPeopleMonth(transactions, (t) => findByName(t.party!), "2026-03"),
  ).toMatchObject([{ sent: 150.3, received: 40 }]);
});

it("moves names between saved people without leaving empty ones", () => {
  const saved = [
    { id: "a", names: ["SARA A**"] },
    { id: "b", names: ["SARA ALI", "S. ALI"] },
  ];
  expect(
    savePerson(saved, { id: "c", names: ["sara a**", "SARA ALI"] }),
  ).toEqual([
    { id: "b", names: ["S. ALI"] },
    { id: "c", names: ["sara a**", "SARA ALI"] },
  ]);
  expect(getMissingPeople(saved, [{ id: "z", names: ["sara ali"] }])).toEqual(
    [],
  );
});
