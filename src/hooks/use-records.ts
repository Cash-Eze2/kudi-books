import { useQuery } from "@tanstack/react-query";
import type { UseQueryResult } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type Customer = Tables<"customers">;
export type Product = Tables<"products">;
export type Bill = Tables<"bills">;

export function useCustomers(businessId: string): UseQueryResult<Array<Customer>> {
  return useQuery({
    queryKey: ["customers", businessId],
    queryFn: async (): Promise<Array<Customer>> => {
      const { data, error } = await supabase.from("customers").select("*").eq("business_id", businessId).order("name");
      if (error !== null) {
        throw error;
      }
      return data;
    },
  });
}

export function useProducts(businessId: string): UseQueryResult<Array<Product>> {
  return useQuery({
    queryKey: ["products", businessId],
    queryFn: async (): Promise<Array<Product>> => {
      const { data, error } = await supabase.from("products").select("*").eq("business_id", businessId).order("name");
      if (error !== null) {
        throw error;
      }
      return data;
    },
  });
}

export function useBills(businessId: string): UseQueryResult<Array<Bill>> {
  return useQuery({
    queryKey: ["bills", businessId],
    queryFn: async (): Promise<Array<Bill>> => {
      const { data, error } = await supabase
        .from("bills")
        .select("*")
        .eq("business_id", businessId)
        .order("created_at", { ascending: false });
      if (error !== null) {
        throw error;
      }
      return data;
    },
  });
}
