import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from 'react';
import type { ReactNode } from 'react';
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useActiveBusiness } from "@/hooks/use-business";
import { BusinessForm } from "@/components/app/business-form";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({
    meta: [
      { title: "Settings — Sika Books" },
      { name: "description", content: "Business details and books." },
      { property: "og:title", content: "Settings — Sika Books" },
      { property: "og:description", content: "Business details and books." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Settings,
});

function Settings(): ReactNode {
  const { business, businesses, setActive } = useActiveBusiness();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);

  async function signOut(): Promise<void> {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    void navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold">Settings</h1>
      {businesses.length > 1 ? (
        <section className="space-y-2 rounded-2xl border border-border bg-card p-4">
          <h2 className="font-display font-bold">Your books</h2>
          <div className="flex flex-wrap gap-2">
            {businesses.map((b) => (
              <Button key={b.id} size="sm" variant={b.id === business.id ? "default" : "outline"} onClick={() =>{  setActive(b.id); }}>
                {b.name}
              </Button>
            ))}
          </div>
        </section>
      ) : null}
      <section className="rounded-2xl border border-border bg-card p-4">
        <h2 className="mb-4 font-display font-bold">Business details</h2>
        <BusinessForm key={business.id} existing={business} submitLabel="Save changes" />
      </section>
      <section className="rounded-2xl border border-border bg-card p-4">
        <h2 className="mb-2 font-display font-bold">Another business</h2>
        {adding ? (
          <BusinessForm submitLabel="Create books" onDone={(id) => { setActive(id); setAdding(false); }} />
        ) : (
          <Button variant="outline" onClick={() =>{  setAdding(true); }}>Add separate books</Button>
        )}
      </section>
      <Button variant="ghost" className="w-full text-destructive" onClick={() => void signOut()}>Sign out</Button>
    </div>
  );
}
