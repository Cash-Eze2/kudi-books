import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import type { ReactNode, SyntheticEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useActiveBusiness } from "@/hooks/use-business";
import { useBills } from "@/hooks/use-records";
import { useTransactions } from "@/hooks/use-transactions";
import { EXPENSE_CATEGORIES } from "@/lib/categories";
import { formatMoney } from "@/lib/countries";
import { paymentStatus, round2, sumAmounts } from "@/lib/money";
import { PaymentForm } from "@/components/app/payment-form";
import type { PaymentInput } from "@/components/app/payment-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/_authenticated/bills")({
  head: () => ({
    meta: [
      { title: "Bills — Sika Books" },
      { name: "description", content: "What you owe suppliers and when it is due." },
      { property: "og:title", content: "Bills — Sika Books" },
      { property: "og:description", content: "What you owe suppliers and when it is due." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Bills,
});

function Bills(): ReactNode {
  const { business, country } = useActiveBusiness();
  const { data: bills = [] } = useBills(business.id);
  const { data: txs = [] } = useTransactions(business.id);
  const qc = useQueryClient();
  const [supplier, setSupplier] = useState("");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState(EXPENSE_CATEGORIES[0] ?? "Other expense");
  const [due, setDue] = useState("");
  const [paying, setPaying] = useState<string | null>(null);
  const fmt = (n: number): string => formatMoney(n, business.currency, country.locale);
  const today = new Date().toISOString().slice(0, 10);

  async function refresh(): Promise<void> {
    await qc.invalidateQueries({ queryKey: ["bills", business.id] });
    await qc.invalidateQueries({ queryKey: ["transactions", business.id] });
  }

  async function add(e: SyntheticEvent): Promise<void> {
    e.preventDefault();
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0) {
      toast.error("Enter an amount above zero");
      return;
    }
    const { error } = await supabase.from("bills").insert({
      business_id: business.id,
      supplier: supplier.trim(),
      description: description.trim() === "" ? null : description.trim(),
      amount: value,
      category,
      due_date: due === "" ? null : due,
    });
    if (error !== null) {
      toast.error("Could not save bill");
      return;
    }
    setSupplier(""); setDescription(""); setAmount(""); setDue("");
    await refresh();
    toast.success("Bill saved");
  }

  async function pay(billId: string, billCategory: string, billSupplier: string, total: number, alreadyPaid: number, p: PaymentInput): Promise<void> {
    const { error } = await supabase.from("transactions").insert({
      business_id: business.id,
      direction: "out",
      amount: p.amount,
      method: p.method,
      provider: p.provider,
      category: billCategory,
      note: `Bill: ${billSupplier}`,
      occurred_on: p.date,
      bill_id: billId,
    });
    if (error !== null) {
      toast.error("Could not record payment");
      return;
    }
    await supabase.from("bills").update({ status: paymentStatus(total, alreadyPaid + p.amount) }).eq("id", billId);
    setPaying(null);
    await refresh();
    toast.success("Payment recorded as money out");
  }

  return (
    <div className="space-y-5">
      <h1 className="font-display text-2xl font-bold">Bills</h1>
      <form onSubmit={(e) => void add(e)} className="space-y-3 rounded-2xl border border-border bg-card p-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="b-supplier">Supplier</Label>
            <Input id="b-supplier" required value={supplier} onChange={(e) => { setSupplier(e.target.value); }} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="b-amount">Amount ({country.currencySymbol})</Label>
            <Input id="b-amount" inputMode="decimal" required value={amount} onChange={(e) => { setAmount(e.target.value); }} />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="b-desc">What for (optional)</Label>
          <Input id="b-desc" value={description} onChange={(e) => { setDescription(e.target.value); }} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="b-cat">Category</Label>
            <select id="b-cat" value={category} onChange={(e) => { setCategory(e.target.value); }} className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm">
              {EXPENSE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="b-due">Due date</Label>
            <Input id="b-due" type="date" value={due} onChange={(e) => { setDue(e.target.value); }} />
          </div>
        </div>
        <Button type="submit" className="w-full">Add bill</Button>
      </form>
      <ul className="space-y-3">
        {bills.length === 0 ? <li className="rounded-2xl border border-border bg-card py-8 text-center text-sm text-muted-foreground">No bills yet.</li> : null}
        {bills.map((b) => {
          const paid = sumAmounts(txs.filter((t) => t.bill_id === b.id));
          const left = round2(b.amount - paid);
          const status = paymentStatus(b.amount, paid);
          const overdue = status !== "paid" && b.due_date !== null && b.due_date < today;
          return (
            <li key={b.id} className="rounded-2xl border border-border bg-card p-4">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
                <div className="min-w-0">
                  <p className="truncate font-medium">{b.supplier}</p>
                  <p className="truncate text-xs text-muted-foreground">{b.description ?? b.category}{b.due_date === null ? "" : ` · due ${b.due_date}`}</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold tabular-nums">{fmt(b.amount)}</p>
                  <Badge variant={status === "paid" ? "default" : overdue ? "destructive" : "secondary"}>
                    {status === "paid" ? "Paid" : overdue ? "Overdue" : status === "partial" ? `${fmt(left)} left` : "Unpaid"}
                  </Badge>
                </div>
              </div>
              {status === "paid" ? null : paying === b.id ? (
                <div className="mt-3 border-t border-border pt-3">
                  <PaymentForm defaultAmount={left} submitLabel="Record payment" onSave={(p) => pay(b.id, b.category, b.supplier, b.amount, paid, p)} />
                </div>
              ) : (
                <Button size="sm" variant="outline" className="mt-3" onClick={() => { setPaying(b.id); }}>Pay bill</Button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
