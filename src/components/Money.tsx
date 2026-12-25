import { formatMoneyParts } from "../lib/format";

/** A large amount with quieter currency and decimals. */
export function Money({ value }: { value: number }) {
  const { currency, whole, decimals } = formatMoneyParts(value);
  return (
    <span className="whitespace-nowrap">
      <span className="mr-[0.3em] text-[0.45em] font-normal">{currency}</span>
      {whole}
      <span className="text-[0.55em] font-normal">{decimals}</span>
    </span>
  );
}
