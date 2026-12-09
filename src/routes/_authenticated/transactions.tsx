import { createFileRoute } from "@tanstack/react-router";
import { useState } from 'react';
import type { ReactNode } from 'react';
import { useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useActiveBusiness } from "@/hooks/use-business";
import { useTransactions } from "@/hooks/use-transactions";
import { currentMonth, monthSummary } from "@/lib/money";
import { formatMoney } from "@/lib/countries";
import { AddTransaction } from "@/components/app/add-transaction";
import { TxRow } from "@/components/app/tx-row";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/_authenticated/transactions")({
  head: () => ({
    meta: [
      { title: "Money in & out — Sika Books" },
      { name: "description", content: "Every cash, MoMo and bank transaction." },
      { property: "og:title", content: "Money in & out — Sika Books" },
      { property: "og:description", content: "Every cash, MoMo and bank transaction." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Transactions,
});

function Transactions(): ReactNode {
  const { business, country } = useActiveBusiness();
  const qc = useQueryClient();
  const { data: txs = [] } = useTransactions(business.id);
  const [month, setMonth] = useState(currentMonth());
  const [open, setOpen] = useState(false);
  const [direction, setDirection] = useState<"in" | "out">("in");
  const shown = txs.filter((t) => t.occurred_on.startsWith(month));
  const s = monthSummary(txs, month);
  const fmt = (n: number): string => formatMoney(n, business.currency, country.locale);

  async function remove(id: string): Promise<void> {
    const { error } = await supabase.from("transactions").delete().eq("id", id);
    if (error !== null) {
      toast.error("Could not delete");
      return;
    }
    await qc.invalidateQueries({ queryKey: ["transactions", business.id] });
    await qc.invalidateQueries({ queryKey: ["invoices", business.id] });
    await qc.invalidateQueries({ queryKey: ["invoice"] });
    toast.success("Deleted");
  }

  return (
    <div className="space-y-5">
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3">
        <h1 className="font-display text-2xl font-bold">Money in & out</h1>
        <Input type="month" aria-label="Month" value={month} onChange={(e) =>{  setMonth(e.target.value); }} className="w-40" />
      </header>
      <div className="grid grid-cols-3 gap-2 text-center text-sm">
        <div className="rounded-xl bg-card p-3"><p className="text-xs text-muted-foreground">In</p><p className="font-semibold text-success">{fmt(s.moneyIn)}</p></div>
        <div className="rounded-xl bg-card p-3"><p className="text-xs text-muted-foreground">Out</p><p className="font-semibold text-destructive">{fmt(s.moneyOut)}</p></div>
        <div className="rounded-xl bg-card p-3"><p className="text-xs text-muted-foreground">Profit</p><p className="font-semibold">{fmt(s.profit)}</p></div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Button className="h-12 bg-success text-primary-foreground hover:bg-success/90" onClick={() => { setDirection("in"); setOpen(true); }}>+ Money in</Button>
        <Button variant="destructive" className="h-12" onClick={() => { setDirection("out"); setOpen(true); }}>− Money out</Button>
      </div>
      <section className="rounded-2xl border border-border bg-card px-4">
        {shown.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">No transactions this month.</p>
        ) : (
          <ul className="divide-y divide-border">
            {shown.map((t) => (
              <TxRow
                key={t.id}
                t={t}
                country={country}
                currency={business.currency}
                action={
                  <button type="button" aria-label="Delete transaction" onClick={() => void remove(t.id)} className="p-2 text-muted-foreground hover:text-destructive">
                    <Trash2 className="size-4" />
                  </button>
                }
              />
            ))}
          </ul>
        )}
      </section>
      <AddTransaction open={open} direction={direction} onOpenChange={setOpen} />
    </div>
  );
}
