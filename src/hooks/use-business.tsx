import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { getCountry } from '@/lib/countries';
import type { Country } from '@/lib/countries';

export type Business = Tables<"businesses">;

type BusinessCtx = {
  businesses: Array<Business>;
  business: Business | null;
  country: Country;
  isLoading: boolean;
  setActive: (id: string) => void;
};

const Ctx = createContext<BusinessCtx | null>(null);
const STORAGE_KEY = "sika.activeBusiness";

export const businessesQuery = {
  queryKey: ["businesses"],
  queryFn: async (): Promise<Array<Business>> => {
    const { data, error } = await supabase.from("businesses").select("*").order("created_at");
    if (error !== null) {
      throw error;
    }
    return data;
  },
};

export function BusinessProvider({ children }: { children: ReactNode }): ReactNode {
  const { data, isLoading } = useQuery(businessesQuery);
  const [activeId, setActiveId] = useState<string | null>(null);

  useEffect(() => {
    setActiveId(window.localStorage.getItem(STORAGE_KEY));
  }, []);

  const businesses = data ?? [];
  const business = businesses.find((b) => b.id === activeId) ?? businesses[0] ?? null;

  const setActive = (id: string): void => {
    window.localStorage.setItem(STORAGE_KEY, id);
    setActiveId(id);
  };

  return (
    <Ctx.Provider
      value={{
        businesses,
        business,
        country: getCountry(business?.country_code ?? "GH"),
        isLoading,
        setActive,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useBusiness(): BusinessCtx {
  const ctx = useContext(Ctx);
  if (ctx === null) {
    throw new Error("useBusiness must be used inside BusinessProvider");
  }
  return ctx;
}

/**
 * The active business; only call below the layout that guarantees one exists.
 * @returns the context with a non-null business
 */
export function useActiveBusiness(): BusinessCtx & { business: Business } {
  const ctx = useBusiness();
  const { business } = ctx;
  if (business === null) {
    throw new Error("No active business");
  }
  return { ...ctx, business };
}
