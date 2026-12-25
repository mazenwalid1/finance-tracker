import {
  CircleAlert,
  CircleCheck,
  Info,
  type LucideIcon,
} from "lucide-react";
import type { FinancialInsight } from "../types/analytics.types";

const tones: Record<FinancialInsight["tone"], [LucideIcon, string]> = {
  positive: [CircleCheck, "text-income-ink"],
  negative: [CircleAlert, "text-expense-ink"],
  neutral: [Info, "text-brand"],
};

export function FinancialInsights({
  insights,
}: {
  insights: FinancialInsight[];
}) {
  return (
    <ul className="space-y-4">
      {insights.map(({ id, title, detail, tone }) => {
        const [Icon, color] = tones[tone];
        return (
          <li key={id} className="flex gap-3">
            <Icon
              size={22}
              aria-hidden="true"
              className={`mt-0.5 shrink-0 ${color}`}
            />
            <div>
              <h3 className="font-medium">{title}</h3>
              <p className="text-sm text-muted">{detail}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
