import {
  Bar,
  BarChart,
  CartesianGrid,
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

export function IncomeExpenseChart({
  data,
}: {
  data: MonthlySeriesPoint[];
}) {
  const hasData = data.some((point) => point.income > 0 || point.expenses > 0);

  if (!hasData) {
    return (
      <div className="flex h-72 items-center justify-center text-sm text-faint">
        No income or expense activity in this period.
      </div>
    );
  }

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: -12 }}>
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
            cursor={{ fill: "var(--color-page)" }}
          />
          <Bar dataKey="income" fill="var(--color-income)" radius={[5, 5, 0, 0]} />
          <Bar dataKey="expenses" fill="var(--color-expense)" radius={[5, 5, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
