import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import type { ReactNode, SyntheticEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useActiveBusiness } from "@/hooks/use-business";
import { useProducts } from "@/hooks/use-records";
import { formatMoney } from "@/lib/countries";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/_authenticated/products")({
  head: () => ({
    meta: [
      { title: "Products & stock — Sika Books" },
      { name: "description", content: "Products, prices and stock counts." },
      { property: "og:title", content: "Products & stock — Sika Books" },
      { property: "og:description", content: "Products, prices and stock counts." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Products,
});

function Products(): ReactNode {
  const { business, country } = useActiveBusiness();
  const { data: products = [] } = useProducts(business.id);
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("");

  async function refresh(): Promise<void> {
    await qc.invalidateQueries({ queryKey: ["products", business.id] });
  }

  async function add(e: SyntheticEvent): Promise<void> {
    e.preventDefault();
    const { error } = await supabase.from("products").insert({
      business_id: business.id,
      name: name.trim(),
      price: Number(price) >= 0 ? Number(price) : 0,
      stock: stock.trim() === "" ? null : Number(stock),
    });
    if (error !== null) {
      toast.error("Could not save product");
      return;
    }
    setName(""); setPrice(""); setStock("");
    await refresh();
    toast.success("Product saved");
  }

  async function adjust(id: string, current: number, by: number): Promise<void> {
    const { error } = await supabase.from("products").update({ stock: current + by }).eq("id", id);
    if (error !== null) {
      toast.error("Could not update stock");
      return;
    }
    await refresh();
  }

  async function remove(id: string): Promise<void> {
    await supabase.from("products").delete().eq("id", id);
    await refresh();
  }

  return (
    <div className="space-y-5">
      <h1 className="font-display text-2xl font-bold">Products &amp; stock</h1>
      <form onSubmit={(e) => void add(e)} className="space-y-3 rounded-2xl border border-border bg-card p-4">
        <div className="space-y-1.5">
          <Label htmlFor="p-name">Product or service</Label>
          <Input id="p-name" required value={name} onChange={(e) => { setName(e.target.value); }} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="p-price">Price ({country.currencySymbol})</Label>
            <Input id="p-price" inputMode="decimal" required value={price} onChange={(e) => { setPrice(e.target.value); }} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="p-stock">In stock (optional)</Label>
            <Input id="p-stock" inputMode="decimal" value={stock} onChange={(e) => { setStock(e.target.value); }} />
          </div>
        </div>
        <Button type="submit" className="w-full">Add product</Button>
      </form>
      <ul className="divide-y divide-border rounded-2xl border border-border bg-card px-4">
        {products.length === 0 ? <li className="py-8 text-center text-sm text-muted-foreground">No products yet.</li> : null}
        {products.map((p) => (
          <li key={p.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3">
            <div className="min-w-0">
              <p className="truncate font-medium">{p.name}</p>
              <p className="text-xs text-muted-foreground">
                {formatMoney(p.price, business.currency, country.locale)}
                {p.stock === null ? " · no stock count" : ` · ${p.stock} in stock`}
                {p.stock !== null && p.stock <= 0 ? " · out of stock" : ""}
              </p>
            </div>
            <div className="flex items-center gap-1">
              {p.stock === null ? null : (
                <>
                  <Button size="sm" variant="outline" aria-label={`Remove one ${p.name}`} onClick={() => void adjust(p.id, p.stock ?? 0, -1)}>−</Button>
                  <Button size="sm" variant="outline" aria-label={`Add one ${p.name}`} onClick={() => void adjust(p.id, p.stock ?? 0, 1)}>+</Button>
                </>
              )}
              <button type="button" className="ml-1 text-xs text-muted-foreground underline" onClick={() => void remove(p.id)}>Delete</button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
