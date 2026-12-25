/** Adds amounts in whole piasters so 0.1 + 0.2 is exactly 0.3. */
export const sumMoney = (amounts: number[]) =>
  amounts.reduce((sum, amount) => sum + Math.round(amount * 100), 0) / 100;
