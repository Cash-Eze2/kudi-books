export type TxLike = { direction: string; amount: number | string; occurred_on: string };

export type Summary = { moneyIn: number; moneyOut: number; profit: number };

/**
 * Sums money in, money out and profit for transactions in one month.
 * @param txs - transactions to sum
 * @param month - month as YYYY-MM
 * @returns the month totals
 */
export function monthSummary(txs: Array<TxLike>, month: string): Summary {
  let moneyIn = 0;
  let moneyOut = 0;
  for (const t of txs) {
    if (!t.occurred_on.startsWith(month)) {
      continue;
    }
    const amount = Number(t.amount);
    if (t.direction === "in") {
      moneyIn += amount;
    } else {
      moneyOut += amount;
    }
  }
  return { moneyIn: round2(moneyIn), moneyOut: round2(moneyOut), profit: round2(moneyIn - moneyOut) };
}

export type ItemLike = { quantity: number | string; unit_price: number | string };

export function invoiceTotal(items: Array<ItemLike>): number {
  return round2(items.reduce((sum, i) => sum + Number(i.quantity) * Number(i.unit_price), 0));
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function currentMonth(date = new Date()): string {
  return date.toISOString().slice(0, 7);
}

export type InvoiceAmounts = { subtotal: number; tax: number; total: number };

/**
 * Subtotal, tax and total for invoice lines at a tax rate in percent.
 * @param items - invoice lines
 * @param taxRate - combined tax rate in percent, e.g. 20
 * @returns the three amounts
 */
export function invoiceAmounts(items: Array<ItemLike>, taxRate: number | string): InvoiceAmounts {
  const subtotal = invoiceTotal(items);
  const tax = round2((subtotal * Number(taxRate)) / 100);
  return { subtotal, tax, total: round2(subtotal + tax) };
}

export type PaymentStatus = "unpaid" | "partial" | "paid";

export function paymentStatus(total: number, paid: number): PaymentStatus {
  if (paid <= 0) {
    return "unpaid";
  }
  return round2(paid) >= round2(total) ? "paid" : "partial";
}

export function sumAmounts(rows: Array<{ amount: number | string }>): number {
  return round2(rows.reduce((s, r) => s + Number(r.amount), 0));
}

export type RangeTx = TxLike & { category: string; method: string; provider: string | null };

export type RangeReport = Summary & {
  income: Array<{ key: string; amount: number }>;
  expenses: Array<{ key: string; amount: number }>;
  byMethod: Array<{ key: string; moneyIn: number; moneyOut: number }>;
};

/**
 * Profit and loss between two dates (inclusive, YYYY-MM-DD), grouped by category and payment method.
 * @param txs - transactions
 * @param from - first day
 * @param to - last day
 * @returns totals and groupings, largest first
 */
export function rangeReport(txs: Array<RangeTx>, from: string, to: string): RangeReport {
  const inc = new Map<string, number>();
  const exp = new Map<string, number>();
  const meth = new Map<string, { moneyIn: number; moneyOut: number }>();
  let moneyIn = 0;
  let moneyOut = 0;
  for (const t of txs) {
    if (t.occurred_on < from || t.occurred_on > to) {
      continue;
    }
    const a = Number(t.amount);
    const mKey = t.method === "momo" && t.provider !== null ? t.provider : t.method;
    const m = meth.get(mKey) ?? { moneyIn: 0, moneyOut: 0 };
    if (t.direction === "in") {
      moneyIn += a;
      m.moneyIn += a;
      inc.set(t.category, (inc.get(t.category) ?? 0) + a);
    } else {
      moneyOut += a;
      m.moneyOut += a;
      exp.set(t.category, (exp.get(t.category) ?? 0) + a);
    }
    meth.set(mKey, m);
  }
  const list = (m: Map<string, number>): Array<{ key: string; amount: number }> =>
    [...m.entries()].map(([key, amount]) => ({ key, amount: round2(amount) })).toSorted((x, y) => y.amount - x.amount);
  return {
    moneyIn: round2(moneyIn),
    moneyOut: round2(moneyOut),
    profit: round2(moneyIn - moneyOut),
    income: list(inc),
    expenses: list(exp),
    byMethod: [...meth.entries()].map(([key, v]) => ({ key, moneyIn: round2(v.moneyIn), moneyOut: round2(v.moneyOut) })),
  };
}

export function toCsv(rows: Array<Array<string | number>>): string {
  return rows
    .map((r) => r.map((c) => {
      const raw = String(c);
      const s = c === raw && /^[=+@\t\r-]/u.test(raw) ? `'${raw}` : raw;
      return /[",\r\n]/u.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
    }).join(","))
    .join("\n");
}

/**
 * Remaining amount on one invoice, never a negative customer debt.
 * @param total - invoice total
 * @param paid - recorded income against the invoice
 * @returns outstanding balance
 */
export function outstandingBalance(total: number, paid: number): number {
  return Math.max(0, round2(total - paid));
}
