import { useQuery } from '@tanstack/react-query';
import type { UseQueryResult } from '@tanstack/react-query';
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type Transaction = Tables<"transactions">;

export function useTransactions(businessId: string): UseQueryResult<Array<Transaction>> {
  return useQuery({
    queryKey: ["transactions", businessId],
    queryFn: async (): Promise<Array<Transaction>> => {
      const { data, error } = await supabase
        .from("transactions")
        .select("*")
        .eq("business_id", businessId)
        .order("occurred_on", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(1000);
      if (error !== null) {
        throw error;
      }
      return data;
    },
  });
}
