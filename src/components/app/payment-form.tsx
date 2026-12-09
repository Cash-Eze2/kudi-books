import { useState } from "react";
import type { ReactNode, SyntheticEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useActiveBusiness } from "@/hooks/use-business";
import { toast } from "sonner";

export type PaymentInput = { amount: number; method: string; provider: string | null; date: string };

type Props = { maxAmount?: number; defaultAmount: number; submitLabel: string; onSave: (p: PaymentInput) => Promise<void> };

/**
 * Amount, method and date for paying an invoice or bill.
 * @param props - payment defaults, maximum and save handler
 * @param props.defaultAmount - initial payment amount
 * @param props.maxAmount - optional outstanding balance limit
 * @param props.submitLabel - save button label
 * @param props.onSave - persists the payment
 * @returns payment form
 */
export function PaymentForm({ defaultAmount, maxAmount, submitLabel, onSave }: Props): ReactNode {
  const { country } = useActiveBusiness();
  const [amount, setAmount] = useState(defaultAmount > 0 ? String(defaultAmount) : "");
  const [method, setMethod] = useState("cash");
  const [provider, setProvider] = useState(country.mobileMoney[0]?.id ?? "");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [saving, setSaving] = useState(false);

  async function submit(e: SyntheticEvent): Promise<void> {
    e.preventDefault();
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0 || (maxAmount !== undefined && value > maxAmount)) {
      toast.error("Enter a positive amount within the balance due");
      return;
    }
    setSaving(true);
    try {
      await onSave({ amount: value, method, provider: method === "momo" ? provider : null, date });
    } catch {
      toast.error("Could not save payment. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={(e) => void submit(e)} className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="pay-amount">Amount ({country.currencySymbol})</Label>
          <Input id="pay-amount" type="number" min="0.01" step="0.01" max={maxAmount} inputMode="decimal" required value={amount} onChange={(e) => { setAmount(e.target.value); }} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="pay-date">Date</Label>
          <Input id="pay-date" type="date" required value={date} onChange={(e) => { setDate(e.target.value); }} />
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {["cash", "momo", "bank"].map((m) => (
          <Button
            key={m}
            type="button"
            aria-pressed={method === m}
            onClick={() => { setMethod(m); }}
            variant={method === m ? "default" : "outline"}
            className="h-10 capitalize"
          >
            {m === "momo" ? "MoMo" : m}
          </Button>
        ))}
      </div>
      {method === "momo" ? (
        <select aria-label="MoMo network" value={provider} onChange={(e) => { setProvider(e.target.value); }} className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm">
          {country.mobileMoney.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      ) : null}
      <Button type="submit" className="h-11 w-full" disabled={saving || (method === "momo" && provider === "")}>{saving ? "Saving…" : submitLabel}</Button>
    </form>
  );
}
