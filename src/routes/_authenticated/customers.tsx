import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import type { ReactNode, SyntheticEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useActiveBusiness } from "@/hooks/use-business";
import { useCustomers } from "@/hooks/use-records";
import { useInvoices } from "@/hooks/use-invoices";
import { invoiceAmounts, outstandingBalance, round2, sumAmounts } from "@/lib/money";
import { formatMoney } from "@/lib/countries";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/_authenticated/customers")({
  head: () => ({
    meta: [
      { title: "Customers — Sika Books" },
      { name: "description", content: "Saved customers and what each one owes." },
      { property: "og:title", content: "Customers — Sika Books" },
      { property: "og:description", content: "Saved customers and what each one owes." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Customers,
});

type CustomerBalance = { owed: number; count: number };

function Customers(): ReactNode {
  const { business, country } = useActiveBusiness();
  const { data: customers = [] } = useCustomers(business.id);
  const { data: invoices = [] } = useInvoices(business.id);
  const qc = useQueryClient();
  const [expanded, setExpanded] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");

  function owed(id: string, cname: string): CustomerBalance {
    const mine = invoices.filter((i) => i.customer_id === id || (i.customer_id === null && i.customer_name === cname));
    let total = 0;
    for (const i of mine) {
      total += outstandingBalance(invoiceAmounts(i.invoice_items, i.tax_rate).total, sumAmounts(i.transactions));
    }
    return { owed: round2(Math.max(total, 0)), count: mine.length };
  }

  async function add(e: SyntheticEvent): Promise<void> {
    e.preventDefault();
    const { error } = await supabase.from("customers").insert({
      business_id: business.id,
      name: name.trim(),
      phone: phone.trim() === "" ? null : phone.trim(),
      email: email.trim() === "" ? null : email.trim(),
    });
    if (error !== null) {
      toast.error("Could not save customer");
      return;
    }
    setName(""); setPhone(""); setEmail("");
    await qc.invalidateQueries({ queryKey: ["customers", business.id] });
    toast.success("Customer saved");
  }

  async function remove(id: string): Promise<void> {
    const { error } = await supabase.from("customers").delete().eq("id", id);
    if (error !== null) {
      toast.error("Could not delete");
      return;
    }
    await qc.invalidateQueries({ queryKey: ["customers", business.id] });
  }

  return (
    <div className="space-y-5">
      <h1 className="font-display text-2xl font-bold">Customers</h1>
      <form onSubmit={(e) => void add(e)} className="space-y-3 rounded-2xl border border-border bg-card p-4">
        <div className="space-y-1.5">
          <Label htmlFor="c-name">Name</Label>
          <Input id="c-name" required value={name} onChange={(e) => { setName(e.target.value); }} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="c-phone">Phone</Label>
            <Input id="c-phone" type="tel" value={phone} onChange={(e) => { setPhone(e.target.value); }} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="c-email">Email</Label>
            <Input id="c-email" type="email" value={email} onChange={(e) => { setEmail(e.target.value); }} />
          </div>
        </div>
        <Button type="submit" className="w-full">Add customer</Button>
      </form>
      <ul className="divide-y divide-border rounded-2xl border border-border bg-card px-4">
        {customers.length === 0 ? <li className="py-8 text-center text-sm text-muted-foreground">No customers yet.</li> : null}
        {customers.map((c) => {
          const o = owed(c.id, c.name);
          return (
            <li key={c.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3">
              <div className="min-w-0">
                <p className="truncate font-medium">{c.name}</p>
                <p className="truncate text-xs text-muted-foreground">{c.phone ?? "No phone"} · {o.count} invoice(s)</p>
              </div>
              <div className="text-right">
                <p className={o.owed > 0 ? "font-semibold text-destructive tabular-nums" : "text-sm text-muted-foreground"}>
                  {o.owed > 0 ? `Owes ${formatMoney(o.owed, business.currency, country.locale)}` : "Nothing owed"}
                </p>
                <Button variant="ghost" size="sm" type="button" onClick={() => void remove(c.id)}>Delete</Button>
              </div>
              <Button variant="outline" size="sm" className="col-span-2" aria-expanded={expanded === c.id} onClick={() => { setExpanded(expanded === c.id ? null : c.id); }}>Invoice history</Button>
              {expanded === c.id ? <ul className="col-span-2 divide-y divide-border">
                {invoices.filter((i) => i.customer_id === c.id || (i.customer_id === null && i.customer_name === c.name)).map((i) => <li key={i.id}>
                  <Link to="/invoices/$id" params={{ id: i.id }} className="flex flex-wrap justify-between gap-2 py-3 text-sm text-primary"><span>{i.number} · {i.issue_date}</span><span>Due {formatMoney(outstandingBalance(invoiceAmounts(i.invoice_items, i.tax_rate).total, sumAmounts(i.transactions)), i.currency, country.locale)}</span></Link>
                </li>)}
                {o.count === 0 ? <li className="py-3 text-sm text-muted-foreground">No invoices yet.</li> : null}
              </ul> : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
