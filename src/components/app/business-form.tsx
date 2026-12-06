import { useState } from 'react';
import type { SyntheticEvent, ReactNode } from 'react';
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { COUNTRIES, getCountry } from "@/lib/countries";
import type { Business } from "@/hooks/use-business";

type Props = { existing?: Business; onDone?: (id: string) => void; submitLabel: string };

export function BusinessForm({ existing, onDone, submitLabel }: Props): ReactNode {
  const qc = useQueryClient();
  const [name, setName] = useState(existing?.name ?? "");
  const [countryCode, setCountryCode] = useState(existing?.country_code ?? "GH");
  const [phone, setPhone] = useState(existing?.phone ?? "");
  const [address, setAddress] = useState(existing?.address ?? "");
  const [saving, setSaving] = useState(false);

  async function submit(e: SyntheticEvent): Promise<void> {
    e.preventDefault();
    setSaving(true);
    const country = getCountry(countryCode);
    const row = {
      name: name.trim(),
      country_code: country.code,
      currency: country.currency,
      phone: phone.trim() === "" ? null : phone.trim(),
      address: address.trim() === "" ? null : address.trim(),
    };
    const res =
      existing === undefined
        ? await supabase.from("businesses").insert(row).select("id").single()
        : await supabase.from("businesses").update(row).eq("id", existing.id).select("id").single();
    setSaving(false);
    if (res.error !== null) {
      toast.error("Could not save. Please try again.");
      return;
    }
    await qc.invalidateQueries({ queryKey: ["businesses"] });
    toast.success("Saved");
    onDone?.(res.data.id);
  }

  return (
    <form onSubmit={(e) => void submit(e)} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="biz-name">Business or your name</Label>
        <Input id="biz-name" required value={name} onChange={(e) =>{  setName(e.target.value); }} placeholder="Ama's Provisions" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="biz-country">Country</Label>
        <select
          id="biz-country"
          value={countryCode}
          onChange={(e) =>{  setCountryCode(e.target.value); }}
          className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm"
        >
          {Object.values(COUNTRIES).map((c) => (
            <option key={c.code} value={c.code}>
              {c.name} ({c.currency})
            </option>
          ))}
        </select>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="biz-phone">Phone (shown on invoices)</Label>
        <Input id="biz-phone" type="tel" value={phone} onChange={(e) =>{  setPhone(e.target.value); }} placeholder="024 123 4567" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="biz-address">Location</Label>
        <Input id="biz-address" value={address} onChange={(e) =>{  setAddress(e.target.value); }} placeholder="Makola Market, Accra" />
      </div>
      <Button type="submit" className="h-12 w-full text-base" disabled={saving}>
        {saving ? "Saving…" : submitLabel}
      </Button>
    </form>
  );
}
