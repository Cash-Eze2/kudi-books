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
