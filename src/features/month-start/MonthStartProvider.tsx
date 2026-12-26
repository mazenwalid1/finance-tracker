import { type ReactNode } from "react";
import { useStoredState } from "../../hooks/useStoredState";
import { toLocalIsoDate } from "../../lib/dates";
import { getMonthOf, isStartDay } from "../../lib/months";
import { MonthStartContext } from "./month-start-context";

export function MonthStartProvider({ children }: { children: ReactNode }) {
  const {
    value: startDay,
    setValue,
    canResetStorage,
    clearUnreadableStorage,
  } = useStoredState<number>("month-start", 1, isStartDay);

  return (
    <MonthStartContext.Provider
      value={{
        startDay,
        setStartDay: (day) => {
          // Only a setting, so an unreadable one can simply be replaced.
          if (canResetStorage) clearUnreadableStorage();
          setValue(day);
        },
        currentMonth: getMonthOf(toLocalIsoDate(new Date()), startDay),
      }}
    >
      {children}
    </MonthStartContext.Provider>
  );
}
