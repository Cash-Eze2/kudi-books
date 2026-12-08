import { useQuery } from '@tanstack/react-query';
import type { UseQueryResult } from '@tanstack/react-query';
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type Invoice = Tables<"invoices">;
export type InvoiceItem = Tables<"invoice_items">;
export type InvoicePayment = { id: string; amount: number; occurred_on: string; method: string; provider: string | null };
export type InvoiceWithItems = Invoice & { invoice_items: Array<InvoiceItem>; transactions: Array<InvoicePayment> };

export function useInvoices(businessId: string): UseQueryResult<Array<InvoiceWithItems>> {
  return useQuery({
    queryKey: ["invoices", businessId],
    queryFn: async (): Promise<Array<InvoiceWithItems>> => {
      const { data, error } = await supabase
        .from("invoices")
        .select("*, invoice_items(*), transactions(id, amount, occurred_on, method, provider)")
        .eq("business_id", businessId)
        .order("created_at", { ascending: false });
      if (error !== null) {
        throw error;
      }
      return data;
    },
  });
}

export function useInvoice(id: string): UseQueryResult<InvoiceWithItems | null> {
  return useQuery({
    queryKey: ["invoice", id],
    queryFn: async (): Promise<InvoiceWithItems | null> => {
      const { data, error } = await supabase.from("invoices").select("*, invoice_items(*), transactions(id, amount, occurred_on, method, provider)").eq("id", id).maybeSingle();
      if (error !== null) {
        throw error;
      }
      return data;
    },
  });
}

export function nextInvoiceNumber(existing: Array<{ number: string }>): string {
  let max = 0;
  for (const inv of existing) {
    const n = Number(inv.number.replaceAll(/\D/gu, ""));
    if (Number.isFinite(n) && n > max) {
      max = n;
    }
  }
  return `INV-${String(max + 1).padStart(4, "0")}`;
}
