export const DAY_MS = 86_400_000;

/** The date where the person is, not in UTC: "2026-03-05". */
export const toLocalIsoDate = (date: Date) => {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
};
