export const formatMoney = (n: number) =>
  new Intl.NumberFormat("en-EG", {
    style: "currency",
    currency: "EGP",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);

/** Leaves the year out when it is the current one. */
export const formatDate = (iso: string) =>
  new Date(iso + "T00:00:00").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: iso.startsWith(`${new Date().getFullYear()}-`)
      ? undefined
      : "numeric",
  });

/** Short chart labels: 500, 1.5K, 2M. */
export const formatAxisAmount = (value: number) =>
  new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);

export const formatShortMonth = (monthKey: string) =>
  new Intl.DateTimeFormat("en-US", { month: "short" }).format(
    new Date(`${monthKey}-01T00:00:00`),
  );

export const formatMonth = (monthKey: string) => {
  const [year, month] = monthKey.split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    year: "numeric",
  }).format(new Date(year, month - 1, 1));
};

/** "Thu, Dec 10", with the year when it is not the current one. */
export const formatDay = (iso: string) =>
  new Date(iso + "T00:00:00").toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: iso.startsWith(`${new Date().getFullYear()}-`)
      ? undefined
      : "numeric",
  });

export const formatMoneyParts = (n: number) => {
  const text = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);
  const dot = text.lastIndexOf(".");
  return {
    currency: "EGP",
    whole: text.slice(0, dot).replace("-", "\u2212"),
    decimals: text.slice(dot),
  };
};
