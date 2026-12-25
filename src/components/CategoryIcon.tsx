import {
  ArrowLeftRight,
  Banknote,
  Car,
  Clapperboard,
  Fuel,
  GraduationCap,
  HeartPulse,
  House,
  Plane,
  ReceiptText,
  Shirt,
  ShoppingBasket,
  Tag,
  Utensils,
  Wallet,
  type LucideIcon,
} from "lucide-react";

const ICONS: [RegExp, LucideIcon][] = [
  [/grocer|market|بقالة/i, ShoppingBasket],
  [/food|eat|restaurant|coffee|cafe|طعام|أكل/i, Utensils],
  [/fuel|petrol|بنزين/i, Fuel],
  [/transport|car|taxi|مواصلات/i, Car],
  [/rent|home|house|إيجار|بيت/i, House],
  [/entertain|cinema|movie|fun|ترفيه/i, Clapperboard],
  [/health|pharmacy|doctor|صحة/i, HeartPulse],
  [/bill|phone|internet|فواتير/i, ReceiptText],
  [/cloth|ملابس/i, Shirt],
  [/travel|سفر/i, Plane],
  [/school|education|course|تعليم/i, GraduationCap],
  [/salary|wage|مرتب|راتب/i, Wallet],
  [/transfer|تحويل/i, ArrowLeftRight],
  [/cash|atm|كاش/i, Banknote],
];

export function CategoryIcon({ category }: { category: string }) {
  const Icon = ICONS.find(([pattern]) => pattern.test(category))?.[1] ?? Tag;
  return (
    <span
      aria-hidden="true"
      className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-sunk text-brand"
    >
      <Icon size={20} strokeWidth={1.75} />
    </span>
  );
}
