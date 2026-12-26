import { formatDate, formatMonth } from "../../lib/format";
import { getMonthRange } from "../../lib/months";
import { useMonthStart } from "./month-start-context";

const DAYS = Array.from({ length: 31 }, (_, index) => index + 1);

export function MonthStartSelect({
  onChange,
}: {
  onChange: (day: number) => void;
}) {
  const { startDay, currentMonth } = useMonthStart();
  const { from, to } = getMonthRange(currentMonth, startDay);

  return (
    <div>
      <p className="text-muted">
        If your salary comes at the end of the month, choose that day so it
        counts for the month it pays for. If it sometimes comes early, choose a
        day or two before.
      </p>
      <label className="field-label mt-4 max-w-xs">
        My month starts on day
        <select
          value={startDay}
          onChange={(event) => onChange(Number(event.target.value))}
          className="field"
        >
          {DAYS.map((day) => (
            <option key={day} value={day}>
              {day}
            </option>
          ))}
        </select>
      </label>
      <p role="status" className="mt-2 text-sm text-muted">
        {formatMonth(currentMonth)} is {formatDate(from)} to {formatDate(to)}.
        {startDay > 28 && " Shorter months start on their last day."}
      </p>
    </div>
  );
}
