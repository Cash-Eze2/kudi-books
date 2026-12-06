import { createFileRoute, Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { FileText, PieChart, Smartphone, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Sika Books — Simple accounting for Ghana's small businesses" },
      { name: "description", content: "Record cash, MoMo and bank money, send invoices on WhatsApp and see your profit — from your phone." },
      { property: "og:title", content: "Sika Books — Simple accounting for Ghana's small businesses" },
      { property: "og:description", content: "Record cash, MoMo and bank money, send invoices on WhatsApp and see your profit — from your phone." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const FEATURES = [
  { icon: Wallet, title: "Cash, MoMo & bank", body: "Tag every cedi: MTN MoMo, Telecel Cash, AirtelTigo Money, cash or bank." },
  { icon: FileText, title: "Invoices on WhatsApp", body: "Make an invoice in seconds, send it on WhatsApp or download the PDF." },
  { icon: PieChart, title: "Your profit, clearly", body: "One screen: money in, money out and profit this month." },
  { icon: Smartphone, title: "Made for your phone", body: "Big buttons, quick entry. Run your books from the shop floor." },
];

function Index(): ReactNode {
  return (
    <div className="min-h-screen">
      <section className="bg-hero px-5 pb-16 pt-8 text-primary-foreground">
        <div className="mx-auto max-w-5xl">
          <nav className="flex items-center justify-between">
            <span className="font-display text-xl font-extrabold">Sika Books</span>
            <Link to="/auth" className="text-sm font-semibold">Sign in</Link>
          </nav>
          <div className="mt-14 max-w-2xl">
            <p className="inline-block rounded-full bg-accent px-3 py-1 text-xs font-bold text-accent-foreground">Made in Ghana, for Africa</p>
            <h1 className="mt-5 font-display text-4xl font-extrabold leading-tight md:text-6xl">Know where every cedi goes.</h1>
            <p className="mt-4 text-lg opacity-90">Simple, affordable books for traders, shops and freelancers. Record money in and out, send invoices and see your profit — all from your phone.</p>
            <Button asChild size="lg" className="mt-8 h-13 bg-accent px-7 text-base font-bold text-accent-foreground hover:bg-accent/90">
              <Link to="/auth">Start free</Link>
            </Button>
          </div>
        </div>
      </section>
      <section className="mx-auto grid max-w-5xl gap-4 px-5 py-14 sm:grid-cols-2">
        {FEATURES.map((f) => (
          <div key={f.title} className="rounded-2xl border border-border bg-card p-5">
            <f.icon className="size-6 text-primary" />
            <h2 className="mt-3 font-display text-lg font-bold">{f.title}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{f.body}</p>
          </div>
        ))}
      </section>
      <footer className="pb-10 text-center text-xs text-muted-foreground">© Sika Books</footer>
    </div>
  );
}
