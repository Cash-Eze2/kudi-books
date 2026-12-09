import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import type { ReactNode } from "react";
import { Download } from "lucide-react";
import { useActiveBusiness } from "@/hooks/use-business";
import { useTransactions } from "@/hooks/use-transactions";
import { currentMonth, rangeReport, toCsv } from "@/lib/money";
import { formatMoney } from "@/lib/countries";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/_authenticated/reports")({
  head: () => ({ meta: [
    { title: "Profit & loss reports — Sika Books" },
    { name: "description", content: "Period cash-basis profit and loss, payment method totals and CSV exports for your books." },
    { property: "og:title", content: "Profit & loss reports — Sika Books" },
    { property: "og:description", content: "Review income, expenses and cash-basis profit for any date range." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: Reports,
});

function saveCsv(rows: Array<Array<string | number>>, name: string): void {
  const url = URL.createObjectURL(new Blob(["\uFEFF", toCsv(rows)], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

function Reports(): ReactNode {
  const { business, country } = useActiveBusiness();
  const { data: txs = [], isLoading, error } = useTransactions(business.id);
  const [from, setFrom] = useState(`${currentMonth()}-01`);
  const [to, setTo] = useState(new Date().toISOString().slice(0, 10));
  const valid = from !== "" && to !== "" && from <= to;
  const report = rangeReport(txs, from, to);
  const fmt = (n: number): string => formatMoney(n, business.currency, country.locale);
  const methodName = (key: string): string => country.mobileMoney.find((m) => m.id === key)?.name ?? (key === "cash" ? "Cash" : key === "bank" ? "Bank" : key);

  function exportReport(): void {
    saveCsv([
      [business.name, "Cash-basis profit & loss", from, to, business.currency],
      ["Money in", report.moneyIn], ["Money out", report.moneyOut], ["Profit", report.profit],
      [], ["Income category", "Amount"], ...report.income.map((r) => [r.key, r.amount]),
      [], ["Expense category", "Amount"], ...report.expenses.map((r) => [r.key, r.amount]),
      [], ["Payment method", "Money in", "Money out"], ...report.byMethod.map((r) => [methodName(r.key), r.moneyIn, r.moneyOut]),
    ], `profit-loss-${from}-${to}.csv`);
  }

  function exportTransactions(): void {
    saveCsv([
      ["Date", "Direction", "Amount", "Currency", "Method", "Network", "Category", "Note"],
      ...txs.filter((t) => t.occurred_on >= from && t.occurred_on <= to).map((t) => [t.occurred_on, t.direction, t.amount, business.currency, t.method, t.provider === null ? "" : methodName(t.provider), t.category, t.note ?? ""]),
    ], `transactions-${from}-${to}.csv`);
  }

  return <div className="space-y-6">
    <header><h1 className="font-display text-2xl font-bold">Profit & loss</h1><p className="text-sm text-muted-foreground">{business.name} · Cash basis · {business.currency}</p></header>
    <div className="grid grid-cols-2 gap-3">
      <div className="space-y-1.5"><Label htmlFor="report-from">From</Label><Input id="report-from" type="date" value={from} onChange={(e) => { setFrom(e.target.value); }} /></div>
      <div className="space-y-1.5"><Label htmlFor="report-to">To</Label><Input id="report-to" type="date" value={to} onChange={(e) => { setTo(e.target.value); }} /></div>
    </div>
    {valid ? isLoading ? <p className="text-muted-foreground">Loading your report…</p> : error === null ? <>
      <dl className="divide-y divide-border border-y border-border">
        {[{ label: "Money in", value: report.moneyIn }, { label: "Money out", value: report.moneyOut }, { label: "Profit", value: report.profit }].map(({ label, value }) => <div key={label} className="flex flex-wrap justify-between gap-2 py-4"><dt className="font-medium">{label}</dt><dd className="font-display text-xl font-bold tabular-nums">{fmt(value)}</dd></div>)}
      </dl>
      {report.income.length === 0 && report.expenses.length === 0 ? <p className="text-sm text-muted-foreground">No transactions in this period.</p> : null}
      <div className="grid gap-6 sm:grid-cols-2">
        {[{ title: "Income", rows: report.income }, { title: "Expenses", rows: report.expenses }].map((group) => <section key={group.title}><h2 className="mb-2 font-display text-lg font-bold">{group.title}</h2><ul className="divide-y divide-border">{group.rows.map((r) => <li key={r.key} className="flex flex-wrap justify-between gap-2 py-3 text-sm"><span>{r.key}</span><strong>{fmt(r.amount)}</strong></li>)}</ul></section>)}
      </div>
      <section><h2 className="mb-2 font-display text-lg font-bold">Cash & payment networks</h2><div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b border-border"><th className="py-3 text-left font-medium">Method</th><th className="px-2 text-right font-medium">In</th><th className="text-right font-medium">Out</th></tr></thead><tbody>{report.byMethod.map((r) => <tr key={r.key} className="border-b border-border"><td className="py-3">{methodName(r.key)}</td><td className="px-2 text-right tabular-nums">{fmt(r.moneyIn)}</td><td className="text-right tabular-nums">{fmt(r.moneyOut)}</td></tr>)}</tbody></table></div></section>
    </> : <p role="alert" className="text-destructive">Could not load your transactions.</p> : <p role="alert" className="text-sm text-destructive">Choose an end date on or after the start date.</p>}
    <div className="flex flex-wrap gap-3">
      <Button variant="outline" disabled={!valid || isLoading || error !== null} onClick={exportReport}><Download className="size-4" />Report CSV</Button>
      <Button variant="outline" disabled={!valid || isLoading || error !== null} onClick={exportTransactions}><Download className="size-4" />Transactions CSV</Button>
    </div>
  </div>;
}