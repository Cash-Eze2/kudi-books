import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import type { ReactNode } from 'react';
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Download, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useActiveBusiness } from "@/hooks/use-business";
import { useInvoice } from "@/hooks/use-invoices";
import { invoiceAmounts, outstandingBalance, paymentStatus, sumAmounts } from "@/lib/money";
import { formatMoney, toWhatsAppNumber } from "@/lib/countries";
import { downloadInvoicePdf } from "@/lib/invoice-pdf";
import { Button } from "@/components/ui/button";
import { PaymentForm } from "@/components/app/payment-form";
import type { PaymentInput } from "@/components/app/payment-form";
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
  const [paymentOpen, setPaymentOpen] = useState(false);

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
  const { subtotal, tax, total } = invoiceAmounts(items, invoice.tax_rate);
  const paid = sumAmounts(invoice.transactions);
  const balance = outstandingBalance(total, paid);
  const status = paymentStatus(total, paid);
  const fmt = (n: number): string => formatMoney(n, invoice.currency, country.locale);

  function shareWhatsApp(): void {
    const lines = [
      `Hello ${invoice.customer_name},`,
      `Here is invoice ${invoice.number} from ${business.name}:`,
      "",
      ...items.map((i) => `• ${i.description} × ${i.quantity} = ${fmt(i.quantity * i.unit_price)}`),
      "",
      `Total: ${fmt(total)}`,
      `Paid: ${fmt(paid)}`,
      `Balance due: ${fmt(balance)}`,
      ...(invoice.due_date === null ? [] : [`Due: ${invoice.due_date}`]),
      ...(invoice.notes === null ? [] : ["", invoice.notes]),
      "",
      "Thank you!",
    ];
    const text = encodeURIComponent(lines.join("\n"));
    const phone = invoice.customer_phone === null ? "" : toWhatsAppNumber(invoice.customer_phone, country.dialCode);
    window.open(`https://wa.me/${phone}?text=${text}`, "_blank", "noopener");
  }

  async function recordPayment(payment: PaymentInput): Promise<void> {
    const { error } = await supabase.rpc("record_invoice_payment", {
      p_invoice_id: invoice.id,
      p_amount: payment.amount,
      p_method: payment.method,
      p_provider: payment.provider ?? "",
      p_date: payment.date,
    });
    if (error !== null) {
      toast.error(error.message);
      return;
    }
    setPaymentOpen(false);
    await Promise.all([
      qc.invalidateQueries({ queryKey: ["invoice", invoice.id] }),
      qc.invalidateQueries({ queryKey: ["invoices", business.id] }),
      qc.invalidateQueries({ queryKey: ["transactions", business.id] }),
    ]);
    toast.success("Payment recorded as money in");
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
          <Badge variant={status === "paid" ? "default" : "secondary"}>{status === "paid" ? "Paid" : status === "partial" ? "Part paid" : "Unpaid"}</Badge>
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
        {tax > 0 ? <div className="mt-3 space-y-1 text-sm"><p>Subtotal: {fmt(subtotal)}</p><p>Tax ({invoice.tax_rate}%): {fmt(tax)}</p></div> : null}
        <div className="mt-3 flex items-center justify-between">
          <span className="font-medium">Total</span>
          <span className="font-display text-2xl font-bold tabular-nums">{fmt(total)}</span>
        </div>
        <div className="mt-3 flex flex-wrap justify-between gap-2 text-sm"><span>Paid: {fmt(paid)}</span><strong>Balance due: {fmt(balance)}</strong></div>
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
      {balance > 0 ? (
        <section className="space-y-3 border-t border-border pt-4">
          <Button variant="secondary" className="h-12 w-full" onClick={() => { setPaymentOpen((open) => !open); }}>Record payment</Button>
          {paymentOpen ? <PaymentForm key={balance} defaultAmount={balance} maxAmount={balance} submitLabel="Save payment" onSave={recordPayment} /> : null}
        </section>
      ) : null}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-bold">Payment history</h2>
        {invoice.transactions.length === 0 ? <p className="text-sm text-muted-foreground">No payments recorded.</p> : (
          <ul className="divide-y divide-border">
            {invoice.transactions.toSorted((a, b) => b.occurred_on.localeCompare(a.occurred_on)).map((p) => (
              <li key={p.id} className="flex flex-wrap justify-between gap-2 py-3 text-sm">
                <span>{p.occurred_on} · {country.mobileMoney.find((m) => m.id === p.provider)?.name ?? p.method}</span>
                <strong>{fmt(p.amount)}</strong>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
