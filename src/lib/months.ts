/**
 * Months are keys like "2027-01". They can start on another day than the 1st,
 * for people whose salary for January arrives at the end of December.
 */

/** Months starting after this day are named after the next month. */
const LAST_SAME_NAME = 15;

export const isStartDay = (value: unknown): value is number =>
  Number.isInteger(value) && (value as number) >= 1 && (value as number) <= 31;

export const shiftMonth = (month: string, offset: number) => {
  const [year, number] = month.split("-").map(Number);
  const total = year * 12 + number - 1 + offset;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, "0")}`;
};

/** The start day in a calendar month. Short months start on their last day. */
const startIn = (calendarMonth: string, startDay: number) => {
  const [year, number] = calendarMonth.split("-").map(Number);
  return Math.min(startDay, new Date(year, number, 0).getDate());
};

/** The month a date belongs to. */
export const getMonthOf = (date: string, startDay = 1) => {
  const calendarMonth = date.slice(0, 7);
  if (startDay === 1) return calendarMonth;
  const started = Number(date.slice(8, 10)) >= startIn(calendarMonth, startDay);
  if (startDay > LAST_SAME_NAME) {
    return started ? shiftMonth(calendarMonth, 1) : calendarMonth;
  }
  return started ? calendarMonth : shiftMonth(calendarMonth, -1);
};

/** The first and last date of a month. */
export const getMonthRange = (month: string, startDay = 1) => {
  const getStart = (key: string) => {
    const calendarMonth =
      startDay > LAST_SAME_NAME ? shiftMonth(key, -1) : key;
    const day = startIn(calendarMonth, startDay);
    return { calendarMonth, day };
  };
  const toIso = (calendarMonth: string, day: number) =>
    `${calendarMonth}-${String(day).padStart(2, "0")}`;

  const first = getStart(month);
  const next = getStart(shiftMonth(month, 1));
  return {
    from: toIso(first.calendarMonth, first.day),
    to:
      next.day > 1
        ? toIso(next.calendarMonth, next.day - 1)
        : toIso(
            shiftMonth(next.calendarMonth, -1),
            startIn(shiftMonth(next.calendarMonth, -1), 31),
          ),
  };
};
