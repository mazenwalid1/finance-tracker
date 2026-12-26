import { formatDate } from "../../lib/format";
import { getMonthRange } from "../../lib/months";
import { useMonthStart } from "./month-start-context";

/** "Dec 29 to Jan 28". Hidden when months start on the 1st. */
export function MonthDates({
  month,
  className = "text-muted",
}: {
  month: string;
  className?: string;
}) {
  const { startDay } = useMonthStart();
  if (startDay === 1) return null;
  const { from, to } = getMonthRange(month, startDay);
  return (
    <p className={`text-sm ${className}`}>
      {formatDate(from)} to {formatDate(to)}
    </p>
  );
}
