import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  formatAxisAmount,
  formatMoney,
  formatMonth,
  formatShortMonth,
} from "../../../lib/format";
import { tooltipStyle } from "./chartStyles";
import type { MonthlySeriesPoint } from "../types/analytics.types";

export function SpendingTrendsChart({
  data,
}: {
  data: MonthlySeriesPoint[];
}) {
  const hasData = data.some((point) => point.expenses > 0);

  if (!hasData) {
    return (
      <div className="flex h-72 items-center justify-center text-sm text-faint">
        No expense activity in this period.
      </div>
    );
  }

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
          <CartesianGrid stroke="var(--color-line-soft)" vertical={false} />
          <XAxis
            dataKey="month"
            tickFormatter={formatShortMonth}
            axisLine={false}
            tickLine={false}
            tick={{ fill: "var(--color-faint)", fontSize: 12 }}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={{ fill: "var(--color-faint)", fontSize: 12 }}
            tickFormatter={formatAxisAmount}
          />
          <Tooltip
            contentStyle={tooltipStyle}
            formatter={(value) => formatMoney(Number(value))}
            labelFormatter={(month) => formatMonth(String(month))}
          />
          <Line
            type="monotone"
            dataKey="expenses"
            name="Expenses"
            stroke="var(--color-expense)"
            strokeWidth={3}
            dot={{ fill: "var(--color-surface)", stroke: "var(--color-expense)", strokeWidth: 2, r: 4 }}
            activeDot={{ r: 6 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
