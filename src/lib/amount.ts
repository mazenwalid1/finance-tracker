import { z } from "zod";

export const amountSchema = z
  .number({ error: "Enter an amount" })
  .positive("Must be greater than 0")
  .max(1_000_000_000, "This amount is too large")
  .refine(
    (amount) => Math.abs(amount * 100 - Math.round(amount * 100)) < 1e-4,
    "Use at most 2 decimals",
  );
