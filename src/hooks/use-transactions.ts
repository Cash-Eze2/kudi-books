import { useQuery } from '@tanstack/react-query';
import type { UseQueryResult } from '@tanstack/react-query';
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type Transaction = Tables<"transactions">;

export function useTransactions(businessId: string): UseQueryResult<Array<Transaction>> {
  return useQuery({
    queryKey: ["transactions", businessId],
    queryFn: (): Promise<Array<Transaction>> => {
      const pageSize = 1000;
      async function readPage(offset: number): Promise<Array<Transaction>> {
        const { data, error } = await supabase.from("transactions").select("*").eq("business_id", businessId)
          .order("occurred_on", { ascending: false }).order("created_at", { ascending: false }).order("id")
          .range(offset, offset + pageSize - 1);
        if (error !== null) {
          throw error;
        }
        if (data.length < pageSize) {
          return data;
        }
        return [...data, ...await readPage(offset + pageSize)];
      }
      return readPage(0);
    },
  });
}
