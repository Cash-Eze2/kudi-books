import type { Business } from "@/hooks/use-business";
import type { InvoiceWithItems } from "@/hooks/use-invoices";
import { invoiceAmounts, outstandingBalance, paymentStatus, sumAmounts } from "@/lib/money";

/**
 * Builds the invoice PDF in the browser and downloads it.
 * @param inv - invoice with items
 * @param business - the issuing business
 */
export async function downloadInvoicePdf(inv: InvoiceWithItems, business: Business): Promise<void> {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  // jsPDF's built-in fonts lack the cedi sign, so amounts use the currency code.
  const fmt = (n: number): string => `${inv.currency} ${n.toFixed(2)}`;
  const green: [number, number, number] = [28, 98, 70];
  let y = 60;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.setTextColor(...green);
  doc.text(business.name, 50, y);
  doc.setFontSize(26);
  doc.text("INVOICE", 545, y, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(80, 80, 80);
  y += 18;
  if (business.address !== null) {
    doc.text(business.address, 50, y);
  }
  doc.text(inv.number, 545, y, { align: "right" });
  y += 14;
  if (business.phone !== null) {
    doc.text(business.phone, 50, y);
  }
  doc.text(`Date: ${inv.issue_date}`, 545, y, { align: "right" });
  if (inv.due_date !== null) {
    y += 14;
    doc.text(`Due: ${inv.due_date}`, 545, y, { align: "right" });
  }

  y += 36;
  doc.setTextColor(30, 30, 30);
  doc.setFont("helvetica", "bold");
  doc.text("Bill to", 50, y);
  doc.setFont("helvetica", "normal");
  y += 14;
  doc.text(inv.customer_name, 50, y);
  if (inv.customer_phone !== null) {
    y += 14;
    doc.text(inv.customer_phone, 50, y);
  }

  y += 30;
  doc.setFillColor(...green);
  doc.rect(50, y - 14, 495, 22, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.text("Item", 58, y);
  doc.text("Qty", 350, y, { align: "right" });
  doc.text("Price", 440, y, { align: "right" });
  doc.text("Amount", 537, y, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.setTextColor(30, 30, 30);

  const items = inv.invoice_items.toSorted((a, b) => a.position - b.position);
  for (const it of items) {
    y += 24;
    const q = it.quantity;
    const p = it.unit_price;
    doc.text(it.description.length > 48 ? `${it.description.slice(0, 47)}…` : it.description, 58, y);
    doc.text(String(q), 350, y, { align: "right" });
    doc.text(fmt(p), 440, y, { align: "right" });
    doc.text(fmt(q * p), 537, y, { align: "right" });
  }

  y += 30;
  doc.setDrawColor(200, 200, 200);
  doc.line(330, y - 14, 545, y - 14);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text("Total", 340, y + 4);
  const { total } = invoiceAmounts(items, inv.tax_rate);
  const paid = sumAmounts(inv.transactions);
  doc.text(fmt(total), 537, y + 4, { align: "right" });

  y += 24;
  doc.text(`Paid: ${fmt(paid)}   Balance: ${fmt(outstandingBalance(total, paid))}`, 537, y, { align: "right" });

  if (inv.notes !== null) {
    y += 44;
    doc.setFontSize(10);
    doc.text("Notes", 50, y);
    doc.setFont("helvetica", "normal");
    doc.text(inv.notes.split("\n"), 50, y + 14);
  }
  doc.setFontSize(9);
  doc.setTextColor(140, 140, 140);
  doc.text(`Status: ${paymentStatus(total, paid).toUpperCase()}  ·  Made with Sika Books`, 50, 800);
  doc.save(`${inv.number}.pdf`);
}
