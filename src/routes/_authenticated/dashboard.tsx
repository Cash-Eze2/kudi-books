import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from 'react';
import type { ReactNode } from 'react';
import { Minus, Plus } from "lucide-react";
import { useActiveBusiness } from "@/hooks/use-business";
import { useTransactions } from "@/hooks/use-transactions";
import { currentMonth, monthSummary } from "@/lib/money";
import { formatMoney } from "@/lib/countries";
import { AddTransaction } from "@/components/app/add-transaction";
import { TxRow } from "@/components/app/tx-row";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — Sika Books" },
      { name: "description", content: "Money in, money out and profit this month." },
      { property: "og:title", content: "Dashboard — Sika Books" },
      { property: "og:description", content: "Money in, money out and profit this month." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Dashboard,
});

function Dashboard(): ReactNode {
  const { business, country } = useActiveBusiness();
  const { data: txs = [], isLoading } = useTransactions(business.id);
  const [open, setOpen] = useState(false);
  const [direction, setDirection] = useState<"in" | "out">("in");
  const month = currentMonth();
  const s = monthSummary(txs, month);
  const fmt = (n: number): string => formatMoney(n, business.currency, country.locale);
  const monthName = new Date().toLocaleString(country.locale, { month: "long", year: "numeric" });

  function start(d: "in" | "out"): void {
    setDirection(d);
    setOpen(true);
  }

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm text-muted-foreground">{business.name}</p>
        <h1 className="font-display text-2xl font-bold">{monthName}</h1>
      </header>

      <section className="rounded-2xl bg-hero p-5 text-primary-foreground shadow-lg">
        <p className="text-sm opacity-80">Profit this month</p>
        <p className="mt-1 font-display text-4xl font-extrabold tabular-nums" data-testid="profit">
          {fmt(s.profit)}
        </p>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-primary-foreground/10 p-3">
            <p className="text-xs opacity-80">Money in</p>
            <p className="mt-0.5 font-semibold tabular-nums" data-testid="money-in">{fmt(s.moneyIn)}</p>
          </div>
          <div className="rounded-xl bg-primary-foreground/10 p-3">
            <p className="text-xs opacity-80">Money out</p>
            <p className="mt-0.5 font-semibold tabular-nums" data-testid="money-out">{fmt(s.moneyOut)}</p>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3">
        <Button className="h-14 bg-success text-base text-primary-foreground hover:bg-success/90" onClick={() =>{  start("in"); }}>
          <Plus className="size-5" /> Money in
        </Button>
        <Button variant="destructive" className="h-14 text-base" onClick={() =>{  start("out"); }}>
          <Minus className="size-5" /> Money out
        </Button>
      </div>

      <section className="rounded-2xl border border-border bg-card p-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">Recent</h2>
          <Link to="/transactions" className="text-sm font-medium text-primary">See all</Link>
        </div>
        {isLoading ? (
          <p className="py-6 text-center text-sm text-muted-foreground">Loading…</p>
        ) : txs.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">Nothing recorded yet. Tap Money in or Money out to start.</p>
        ) : (
          <ul className="divide-y divide-border">
            {txs.slice(0, 5).map((t) => (
              <TxRow key={t.id} t={t} country={country} currency={business.currency} />
            ))}
          </ul>
        )}
      </section>

      <AddTransaction open={open} direction={direction} onOpenChange={setOpen} />
    </div>
  );
}
