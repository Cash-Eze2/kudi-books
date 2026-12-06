import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from 'react';
import type { ReactNode } from 'react';
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Download, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useActiveBusiness } from "@/hooks/use-business";
import { useInvoice } from "@/hooks/use-invoices";
import { invoiceTotal } from "@/lib/money";
import { formatMoney, toWhatsAppNumber } from "@/lib/countries";
import { downloadInvoicePdf } from "@/lib/invoice-pdf";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/_authenticated/invoices/$id")({
  head: () => ({
    meta: [
      { title: "Invoice — Sika Books" },
      { name: "description", content: "View, share and download an invoice." },
      { property: "og:title", content: "Invoice — Sika Books" },
      { property: "og:description", content: "View, share and download an invoice." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: InvoiceDetail,
});

function InvoiceDetail(): ReactNode {
  const { id } = Route.useParams();
  const { business, country } = useActiveBusiness();
  const { data: inv, isLoading } = useInvoice(id);
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);

  if (isLoading) {
    return <p className="py-10 text-center text-muted-foreground">Loading…</p>;
  }
  if (inv === undefined || inv === null) {
    return (
      <div className="py-10 text-center">
        <p className="text-muted-foreground">Invoice not found.</p>
        <Link to="/invoices" className="mt-4 inline-block text-primary">Back to invoices</Link>
      </div>
    );
  }

  const invoice = inv;
  const items = invoice.invoice_items.toSorted((a, b) => a.position - b.position);
  const total = invoiceTotal(items);
  const fmt = (n: number): string => formatMoney(n, invoice.currency, country.locale);

  function shareWhatsApp(): void {
    const lines = [
      `Hello ${invoice.customer_name},`,
      `Here is invoice ${invoice.number} from ${business.name}:`,
      "",
      ...items.map((i) => `• ${i.description} × ${i.quantity} = ${fmt(i.quantity * i.unit_price)}`),
      "",
      `Total: ${fmt(total)}`,
      ...(invoice.due_date === null ? [] : [`Due: ${invoice.due_date}`]),
      ...(invoice.notes === null ? [] : ["", invoice.notes]),
      "",
      "Thank you!",
    ];
    const text = encodeURIComponent(lines.join("\n"));
    const phone = invoice.customer_phone === null ? "" : toWhatsAppNumber(invoice.customer_phone, country.dialCode);
    window.open(`https://wa.me/${phone}?text=${text}`, "_blank", "noopener");
  }

  async function toggleStatus(): Promise<void> {
    setBusy(true);
    const next = invoice.status === "paid" ? "unpaid" : "paid";
    const { error } = await supabase.from("invoices").update({ status: next }).eq("id", invoice.id);
    setBusy(false);
    if (error !== null) {
      toast.error("Could not update");
      return;
    }
    await qc.invalidateQueries({ queryKey: ["invoice", invoice.id] });
    await qc.invalidateQueries({ queryKey: ["invoices", business.id] });
  }

  return (
    <div className="space-y-5">
      <Link to="/invoices" className="inline-flex items-center gap-1 text-sm text-muted-foreground">
        <ArrowLeft className="size-4" /> Invoices
      </Link>
      <article className="rounded-2xl border border-border bg-card p-5">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
          <div className="min-w-0">
            <p className="font-display text-lg font-bold text-primary">{business.name}</p>
            <p className="text-xs text-muted-foreground">{invoice.number} · {invoice.issue_date}</p>
          </div>
          <Badge variant={invoice.status === "paid" ? "default" : "secondary"}>{invoice.status === "paid" ? "Paid" : "Unpaid"}</Badge>
        </div>
        <div className="mt-5">
          <p className="text-xs text-muted-foreground">Bill to</p>
          <p className="font-medium">{invoice.customer_name}</p>
          {invoice.customer_phone === null ? null : <p className="text-sm text-muted-foreground">{invoice.customer_phone}</p>}
        </div>
        <ul className="mt-5 divide-y divide-border border-y border-border">
          {items.map((i) => (
            <li key={i.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 py-2.5 text-sm">
              <span className="min-w-0">{i.description} <span className="text-muted-foreground">× {i.quantity}</span></span>
              <span className="tabular-nums">{fmt(i.quantity * i.unit_price)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex items-center justify-between">
          <span className="font-medium">Total</span>
          <span className="font-display text-2xl font-bold tabular-nums">{fmt(total)}</span>
        </div>
        {invoice.due_date === null ? null : <p className="mt-2 text-sm text-muted-foreground">Due {invoice.due_date}</p>}
        {invoice.notes === null ? null : <p className="mt-3 whitespace-pre-wrap text-sm">{invoice.notes}</p>}
      </article>
      <div className="grid grid-cols-2 gap-3">
        <Button className="h-12 bg-success text-primary-foreground hover:bg-success/90" onClick={shareWhatsApp}>
          <MessageCircle className="size-5" /> WhatsApp
        </Button>
        <Button variant="outline" className="h-12" onClick={() => void downloadInvoicePdf(invoice, business)}>
          <Download className="size-5" /> PDF
        </Button>
      </div>
      <Button variant="secondary" className="h-12 w-full" disabled={busy} onClick={() => void toggleStatus()}>
        {invoice.status === "paid" ? "Mark as unpaid" : "Mark as paid"}
      </Button>
    </div>
  );
}
