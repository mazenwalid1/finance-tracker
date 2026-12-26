export type TransactionType = "income" | "expense";

export type Transaction = {
  id: string;
  type: TransactionType;
  amount: number;
  category: string;
  date: string;
  note?: string;
  /** For bank transfers: the other person's name as the bank wrote it. */
  party?: string;
  /** The bank whose message this came from, or the one you picked. */
  bank?: string;
};

/** Choices made for someone in your transfers. */
export type Person = {
  id: string;
  /** Your own name for them. */
  name?: string;
  /** Every way the bank writes their name. */
  names: string[];
  /** Leaves their transfers out of the totals. */
  excluded?: boolean;
};

export type Budget = {
  category: string;
  /** Monthly limit. */
  amount: number;
};
