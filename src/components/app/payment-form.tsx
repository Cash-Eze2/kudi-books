import { useState } from "react";
import type { ReactNode, SyntheticEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useActiveBusiness } from "@/hooks/use-business";
import { cn } from "@/lib/utils";

export type PaymentInput = { amount: number; method: string; provider: string | null; date: string };

type Props = { defaultAmount: number; submitLabel: string; onSave: (p: PaymentInput) => Promise<void> };

/** Amount, method (cash / MoMo network / bank) and date for paying an invoice or bill. */
export function PaymentForm({ defaultAmount, submitLabel, onSave }: Props): ReactNode {
  const { country } = useActiveBusiness();
  const [amount, setAmount] = useState(defaultAmount > 0 ? String(defaultAmount) : "");
  const [method, setMethod] = useState("cash");
  const [provider, setProvider] = useState(country.mobileMoney[0]?.id ?? "");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [saving, setSaving] = useState(false);

  async function submit(e: SyntheticEvent): Promise<void> {
    e.preventDefault();
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0) {
      return;
    }
    setSaving(true);
    await onSave({ amount: value, method, provider: method === "momo" ? provider : null, date });
    setSaving(false);
  }

  return (
    <form onSubmit={(e) => void submit(e)} className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="pay-amount">Amount ({country.currencySymbol})</Label>
          <Input id="pay-amount" inputMode="decimal" required value={amount} onChange={(e) => { setAmount(e.target.value); }} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="pay-date">Date</Label>
          <Input id="pay-date" type="date" required value={date} onChange={(e) => { setDate(e.target.value); }} />
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {["cash", "momo", "bank"].map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={method === m}
            onClick={() => { setMethod(m); }}
            className={cn("h-10 rounded-lg border text-sm font-semibold capitalize", method === m ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card")}
          >
            {m === "momo" ? "MoMo" : m}
          </button>
        ))}
      </div>
      {method === "momo" ? (
        <select aria-label="MoMo network" value={provider} onChange={(e) => { setProvider(e.target.value); }} className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm">
          {country.mobileMoney.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      ) : null}
      <Button type="submit" className="h-11 w-full" disabled={saving}>{saving ? "Saving…" : submitLabel}</Button>
    </form>
  );
}
