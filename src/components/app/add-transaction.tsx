import { useState } from 'react';
import type { SyntheticEvent, ReactNode } from 'react';
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "@/lib/categories";
import { useActiveBusiness } from "@/hooks/use-business";
import { cn } from "@/lib/utils";

type Direction = "in" | "out";
type Method = "cash" | "momo" | "bank";

type Props = { open: boolean; direction: Direction; onOpenChange: (open: boolean) => void };

export function AddTransaction({ open, direction, onOpenChange }: Props): ReactNode {
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="mx-auto max-w-md">
        <DrawerHeader>
          <DrawerTitle className="font-display text-xl">{direction === "in" ? "Money in" : "Money out"}</DrawerTitle>
        </DrawerHeader>
        {open ? <TxForm direction={direction} onDone={() =>{  onOpenChange(false); }} /> : null}
      </DrawerContent>
    </Drawer>
  );
}

function TxForm({ direction, onDone }: { direction: Direction; onDone: () => void }): ReactNode {
  const { business, country } = useActiveBusiness();
  const qc = useQueryClient();
  const categories = direction === "in" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<Method>("cash");
  const [provider, setProvider] = useState(country.mobileMoney[0]?.id ?? "");
  const [category, setCategory] = useState(categories[0] ?? "Other");
  const [note, setNote] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [saving, setSaving] = useState(false);

  async function submit(e: SyntheticEvent): Promise<void> {
    e.preventDefault();
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0) {
      toast.error("Enter an amount above zero");
      return;
    }
    setSaving(true);
    const { error } = await supabase.from("transactions").insert({
      business_id: business.id,
      direction,
      amount: value,
      method,
      provider: method === "momo" ? provider : null,
      category,
      note: note.trim() === "" ? null : note.trim(),
      occurred_on: date,
    });
    setSaving(false);
    if (error !== null) {
      toast.error("Could not save. Please try again.");
      return;
    }
    await qc.invalidateQueries({ queryKey: ["transactions", business.id] });
    toast.success(direction === "in" ? "Money in recorded" : "Money out recorded");
    onDone();
  }

  const methods: Array<{ id: Method; label: string }> = [
    { id: "cash", label: "Cash" },
    { id: "momo", label: "MoMo" },
    { id: "bank", label: "Bank" },
  ];

  return (
    <form onSubmit={(e) => void submit(e)} className="space-y-4 overflow-y-auto px-4 pb-6">
      <div className="space-y-1.5">
        <Label htmlFor="tx-amount">Amount ({country.currencySymbol})</Label>
        <Input
          id="tx-amount"
          inputMode="decimal"
          autoFocus
          required
          value={amount}
          onChange={(e) =>{  setAmount(e.target.value); }}
          placeholder="0.00"
          className="h-14 font-display text-2xl"
        />
      </div>
      <fieldset className="space-y-1.5">
        <legend className="text-sm font-medium">Paid by</legend>
        <div className="grid grid-cols-3 gap-2">
          {methods.map((m) => (
            <button
              key={m.id}
              type="button"
              aria-pressed={method === m.id}
              onClick={() =>{  setMethod(m.id); }}
              className={cn(
                "h-11 rounded-lg border text-sm font-semibold",
                method === m.id ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card",
              )}
            >
              {m.label}
            </button>
          ))}
        </div>
      </fieldset>
      {method === "momo" ? (
        <div className="space-y-1.5">
          <Label htmlFor="tx-provider">MoMo network</Label>
          <select
            id="tx-provider"
            value={provider}
            onChange={(e) =>{  setProvider(e.target.value); }}
            className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm"
          >
            {country.mobileMoney.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
      ) : null}
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="tx-category">Category</Label>
          <select
            id="tx-category"
            value={category}
            onChange={(e) =>{  setCategory(e.target.value); }}
            className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm"
          >
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="tx-date">Date</Label>
          <Input id="tx-date" type="date" required value={date} onChange={(e) =>{  setDate(e.target.value); }} />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="tx-note">Note (optional)</Label>
        <Input id="tx-note" value={note} onChange={(e) =>{  setNote(e.target.value); }} placeholder="e.g. 2 bags of rice" />
      </div>
      <Button type="submit" className="h-12 w-full text-base" disabled={saving}>
        {saving ? "Saving…" : "Save"}
      </Button>
    </form>
  );
}
