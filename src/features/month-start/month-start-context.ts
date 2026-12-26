import { createContext, useContext } from "react";

export type MonthStartContextValue = {
  /** The day months start on, from 1 to 31. */
  startDay: number;
  setStartDay: (day: number) => void;
  /** The month that today belongs to. */
  currentMonth: string;
};

export const MonthStartContext = createContext<MonthStartContextValue | null>(
  null,
);

export function useMonthStart() {
  const context = useContext(MonthStartContext);
  if (!context) {
    throw new Error("useMonthStart must be used inside MonthStartProvider");
  }
  return context;
}
