import {
  ChartColumn,
  House,
  ListOrdered,
  PiggyBank,
  Plus,
  Settings,
  type LucideIcon,
} from "lucide-react";
import type { View } from "../hooks/useRoute";

const ITEMS: { view: View; label: string; icon: LucideIcon; wide?: true }[] = [
  { view: "home", label: "Home", icon: House },
  { view: "activity", label: "Activity", icon: ListOrdered },
  { view: "budgets", label: "Budgets", icon: PiggyBank },
  // On phones, Home links to it.
  { view: "trends", label: "Trends", icon: ChartColumn, wide: true },
  { view: "settings", label: "Settings", icon: Settings },
];

/** Bottom bar on phones, side rail on wide screens. */
export function Nav({ view, onAdd }: { view: View; onAdd: () => void }) {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-page pb-[env(safe-area-inset-bottom)] lg:inset-y-0 lg:right-auto lg:w-56 lg:border-t-0 lg:border-r lg:p-4"
    >
      <p className="mb-6 hidden items-center gap-2.5 px-2 pt-2 font-semibold lg:flex">
        <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" className="size-8" />
        Finance Tracker
      </p>
      <div className="mx-auto grid h-16 max-w-md grid-cols-5 items-center lg:flex lg:h-auto lg:max-w-none lg:flex-col lg:items-stretch lg:gap-1">
        <button
          type="button"
          onClick={onAdd}
          aria-label="Add transaction"
          className="order-3 mx-auto flex size-13 items-center justify-center rounded-2xl bg-brand-fill text-white hover:bg-brand-fill-hover lg:order-first lg:mx-0 lg:mb-4 lg:h-12 lg:w-full lg:gap-2"
        >
          <Plus size={24} aria-hidden="true" />
          <span className="hidden font-medium lg:inline">Add transaction</span>
        </button>
        {ITEMS.map(({ view: target, label, icon: Icon, wide }, index) => (
          <a
            key={target}
            href={`#${target}`}
            aria-current={view === target ? "page" : undefined}
            style={{ order: index < 2 ? index + 1 : index + 2 }}
            className={`${wide ? "hidden lg:flex" : "flex"} h-14 flex-col items-center justify-center gap-1 rounded-xl text-xs text-faint hover:text-ink aria-[current]:font-medium aria-[current]:text-brand lg:h-11 lg:flex-row lg:justify-start lg:gap-3 lg:px-3 lg:text-[15px] lg:aria-[current]:bg-brand-soft`}
          >
            <Icon size={22} strokeWidth={1.75} aria-hidden="true" />
            {label}
          </a>
        ))}
      </div>
    </nav>
  );
}
