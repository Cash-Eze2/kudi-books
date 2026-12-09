import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from 'react';
import type { SyntheticEvent, ReactNode } from 'react';
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useActiveBusiness } from "@/hooks/use-business";
import { useCustomers } from "@/hooks/use-records";
import { nextInvoiceNumber, useInvoices } from "@/hooks/use-invoices";
import { invoiceTotal } from "@/lib/money";
import { formatMoney } from "@/lib/countries";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/_authenticated/invoices/new")({
  head: () => ({
    meta: [
      { title: "New invoice — Sika Books" },
      { name: "description", content: "Create a new invoice." },
      { property: "og:title", content: "New invoice — Sika Books" },
      { property: "og:description", content: "Create a new invoice." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: NewInvoice,
});

type Line = { key: number; description: string; quantity: string; unit_price: string };

function NewInvoice(): ReactNode {
  const { business, country } = useActiveBusiness();
  const { data: existing = [] } = useInvoices(business.id);
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { data: customers = [], isLoading: customersLoading } = useCustomers(business.id);
  const [customerId, setCustomerId] = useState("");
  const [customer, setCustomer] = useState("");
  const [phone, setPhone] = useState("");
  const [due, setDue] = useState("");
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<Array<Line>>([{ key: 1, description: "", quantity: "1", unit_price: "" }]);
  const [saving, setSaving] = useState(false);
  const total = invoiceTotal(lines.map((l) => ({ quantity: l.quantity === "" ? 0 : l.quantity, unit_price: l.unit_price === "" ? 0 : l.unit_price })));

  function update(key: number, patch: Partial<Line>): void {
    setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  }

  async function submit(e: SyntheticEvent): Promise<void> {
    e.preventDefault();
    const items = lines.filter((l) => l.description.trim() !== "");
    if (items.length === 0) {
      toast.error("Add at least one item");
      return;
    }
    setSaving(true);
    const { data: inv, error } = await supabase
      .from("invoices")
      .insert({
        business_id: business.id,
        number: nextInvoiceNumber(existing),
        customer_name: customer.trim(),
        customer_id: customerId === "" ? null : customerId,
        customer_phone: phone.trim() === "" ? null : phone.trim(),
        due_date: due === "" ? null : due,
        notes: notes.trim() === "" ? null : notes.trim(),
        currency: business.currency,
      })
      .select("id")
      .single();
    if (error !== null) {
      setSaving(false);
      toast.error("Could not save invoice");
      return;
    }
    const { error: itemsError } = await supabase.from("invoice_items").insert(
      items.map((l, i) => ({
        invoice_id: inv.id,
        description: l.description.trim(),
        quantity: Number(l.quantity) > 0 ? Number(l.quantity) : 1,
        unit_price: Number(l.unit_price) >= 0 ? Number(l.unit_price) : 0,
        position: i,
      })),
    );
    setSaving(false);
    if (itemsError !== null) {
      await supabase.from("invoices").delete().eq("id", inv.id);
      toast.error("Could not save the items; please try again");
      return;
    }
    await qc.invalidateQueries({ queryKey: ["invoices", business.id] });
    void navigate({ to: "/invoices/$id", params: { id: inv.id } });
  }

  return (
    <form onSubmit={(e) => void submit(e)} className="space-y-5">
      <h1 className="font-display text-2xl font-bold">New invoice</h1>
      <div className="space-y-4 rounded-2xl border border-border bg-card p-4">
        <div className="space-y-1.5">
          <Label htmlFor="inv-saved-customer">Saved customer</Label>
          <select id="inv-saved-customer" disabled={customersLoading} value={customerId} onChange={(e) => {
            const selected = customers.find((c) => c.id === e.target.value);
            setCustomerId(e.target.value);
            setCustomer(selected?.name ?? "");
            setPhone(selected?.phone ?? "");
          }} className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm">
            <option value="">New / one-off customer</option>
            {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <Label htmlFor="inv-customer">Customer name</Label>
          <Input id="inv-customer" required readOnly={customerId !== ""} value={customer} onChange={(e) =>{  setCustomer(e.target.value); }} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="inv-phone">WhatsApp number</Label>
            <Input id="inv-phone" type="tel" value={phone} onChange={(e) =>{  setPhone(e.target.value); }}  />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="inv-due">Due date</Label>
            <Input id="inv-due" type="date" value={due} onChange={(e) =>{  setDue(e.target.value); }} />
          </div>
        </div>
      </div>

      <div className="space-y-3 rounded-2xl border border-border bg-card p-4">
        <h2 className="font-display font-bold">Items</h2>
        {lines.map((l, idx) => (
          <div key={l.key} className="grid grid-cols-[minmax(0,1fr)_4rem_5rem_auto] items-end gap-2">
            <div className="min-w-0 space-y-1">
              <Label htmlFor={`d-${l.key}`} className="text-xs">Item {idx + 1}</Label>
              <Input id={`d-${l.key}`} value={l.description} onChange={(e) =>{  update(l.key, { description: e.target.value }); }} placeholder="Description" />
            </div>
            <div className="space-y-1">
              <Label htmlFor={`q-${l.key}`} className="text-xs">Qty</Label>
              <Input id={`q-${l.key}`} inputMode="decimal" value={l.quantity} onChange={(e) =>{  update(l.key, { quantity: e.target.value }); }} />
            </div>
            <div className="space-y-1">
              <Label htmlFor={`p-${l.key}`} className="text-xs">Price</Label>
              <Input id={`p-${l.key}`} inputMode="decimal" value={l.unit_price} onChange={(e) =>{  update(l.key, { unit_price: e.target.value }); }} placeholder="0.00" />
            </div>
            <Button variant="ghost" size="icon" type="button" aria-label={`Remove item ${idx + 1}`} disabled={lines.length === 1} onClick={() =>{  setLines((ls) => ls.filter((x) => x.key !== l.key)); }} className="p-2 text-muted-foreground disabled:opacity-30">
              <Trash2 className="size-4" />
            </Button>
          </div>
        ))}
        <Button type="button" variant="outline" size="sm" onClick={() =>{  setLines((ls) => [...ls, { key: Date.now(), description: "", quantity: "1", unit_price: "" }]); }}>
          <Plus className="size-4" /> Add item
        </Button>
        <div className="flex items-center justify-between border-t border-border pt-3">
          <span className="font-medium">Total</span>
          <span className="font-display text-xl font-bold tabular-nums">{formatMoney(total, business.currency, country.locale)}</span>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="inv-notes">Notes (e.g. MoMo number to pay to)</Label>
        <Textarea id="inv-notes" value={notes} onChange={(e) =>{  setNotes(e.target.value); }} />
      </div>
      <Button type="submit" className="h-12 w-full text-base" disabled={saving}>
        {saving ? "Saving…" : "Create invoice"}
      </Button>
    </form>
  );
}
