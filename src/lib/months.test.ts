import { describe, expect, it } from "vitest";
import { DAY_MS } from "./dates";
import { getMonthOf, getMonthRange, isStartDay, shiftMonth } from "./months";

const dates = Array.from({ length: 4 * 366 }, (_, index) =>
  new Date(Date.UTC(2026, 0, 1) + index * DAY_MS).toISOString().slice(0, 10),
);

describe("months", () => {
  it("puts every date in exactly one month, for every start day", () => {
    for (let startDay = 1; startDay <= 31; startDay++) {
      let previous = getMonthRange(getMonthOf(dates[0], startDay), startDay);
      for (const date of dates) {
        const range = getMonthRange(getMonthOf(date, startDay), startDay);
        if (date < range.from || date > range.to) {
          throw new Error(`${date} is outside its month (day ${startDay})`);
        }
        if (range.from !== previous.from) {
          // The next month starts right after the last one ends.
          expect([range.from, previous.to < date]).toEqual([date, true]);
        }
        previous = range;
      }
    }
  });

  it("names a month after the one most of its days are in", () => {
    expect(getMonthRange("2027-01", 29)).toEqual({
      from: "2026-12-29",
      to: "2027-01-28",
    });
    expect(getMonthRange("2027-01", 5)).toEqual({
      from: "2027-01-05",
      to: "2027-02-04",
    });
    expect(getMonthOf("2026-12-28", 29)).toBe("2026-12");
    expect(getMonthOf("2026-12-29", 29)).toBe("2027-01");
    expect(getMonthOf("2027-01-04", 5)).toBe("2026-12");
  });

  it("starts short months on their last day", () => {
    expect(getMonthRange("2027-03", 31).from).toBe("2027-02-28");
    expect(getMonthRange("2028-03", 30).from).toBe("2028-02-29");
    expect(getMonthRange("2027-05", 31)).toEqual({
      from: "2027-04-30",
      to: "2027-05-30",
    });
  });

  it("keeps calendar months when they start on the 1st", () => {
    expect(getMonthRange("2028-02")).toEqual({
      from: "2028-02-01",
      to: "2028-02-29",
    });
    expect(shiftMonth("2027-01", -13)).toBe("2025-12");
  });

  it("accepts only real days", () => {
    expect([1, 31].every(isStartDay)).toBe(true);
    expect([0, 32, 1.5, "5", null].some(isStartDay)).toBe(false);
  });
});
