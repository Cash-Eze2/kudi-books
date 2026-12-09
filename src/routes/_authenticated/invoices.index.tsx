import { createFileRoute, Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Plus } from "lucide-react";
import { useActiveBusiness } from "@/hooks/use-business";
import { useInvoices } from "@/hooks/use-invoices";
import { invoiceAmounts, outstandingBalance, paymentStatus, sumAmounts } from "@/lib/money";
import { formatMoney } from "@/lib/countries";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/_authenticated/invoices/")({
  head: () => ({
    meta: [
      { title: "Invoices — Sika Books" },
      { name: "description", content: "Create invoices and share them on WhatsApp or as PDF." },
      { property: "og:title", content: "Invoices — Sika Books" },
      { property: "og:description", content: "Create invoices and share them on WhatsApp or as PDF." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Invoices,
});

function Invoices(): ReactNode {
  const { business, country } = useActiveBusiness();
  const { data: invoices = [], isLoading } = useInvoices(business.id);

  return (
    <div className="space-y-5">
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <h1 className="font-display text-2xl font-bold">Invoices</h1>
        <Button asChild>
          <Link to="/invoices/new"><Plus className="size-4" /> New invoice</Link>
        </Button>
      </header>
      <section className="rounded-2xl border border-border bg-card px-4">
        {isLoading ? (
          <p className="py-8 text-center text-sm text-muted-foreground">Loading…</p>
        ) : invoices.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">No invoices yet.</p>
        ) : (
          <ul className="divide-y divide-border">
            {invoices.map((inv) => (
              <li key={inv.id}>
                <Link to="/invoices/$id" params={{ id: inv.id }} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{inv.customer_name}</p>
                    <p className="text-xs text-muted-foreground">{inv.number} · {inv.issue_date}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold tabular-nums">{formatMoney(invoiceAmounts(inv.invoice_items, inv.tax_rate).total, inv.currency, country.locale)}</p>
                    <p className="text-xs text-muted-foreground">Due {formatMoney(outstandingBalance(invoiceAmounts(inv.invoice_items, inv.tax_rate).total, sumAmounts(inv.transactions)), inv.currency, country.locale)}</p>
                    <Badge variant={paymentStatus(invoiceAmounts(inv.invoice_items, inv.tax_rate).total, sumAmounts(inv.transactions)) === "paid" ? "default" : "secondary"}>{paymentStatus(invoiceAmounts(inv.invoice_items, inv.tax_rate).total, sumAmounts(inv.transactions)) === "paid" ? "Paid" : sumAmounts(inv.transactions) > 0 ? "Part paid" : "Unpaid"}</Badge>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
