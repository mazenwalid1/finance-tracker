export type TransactionType = "income" | "expense";

export type Transaction = {
  id: string;
  type: TransactionType;
  amount: number;
  category: string;
  date: string;
  note?: string;
};

export type Budget = {
  category: string;
  /** Monthly limit. */
  amount: number;
};
