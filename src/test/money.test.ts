import { describe, expect, it } from "vitest";
import { invoiceAmounts, invoiceTotal, monthSummary, outstandingBalance, paymentStatus, rangeReport, toCsv } from "@/lib/money";
import { toWhatsAppNumber } from "@/lib/countries";

describe("monthSummary", () => {
  it("profit is money in minus money out for that month only", () => {
    const s = monthSummary(
      [
        { direction: "in", amount: "500.50", occurred_on: "2026-12-02" },
        { direction: "out", amount: 120, occurred_on: "2026-12-05" },
        { direction: "in", amount: 999, occurred_on: "2026-11-30" },
      ],
      "2026-12",
    );
    expect(s).toEqual({ moneyIn: 500.5, moneyOut: 120, profit: 380.5 });
  });
});

describe("invoiceTotal", () => {
  it("sums quantity times price", () => {
    expect(invoiceTotal([{ quantity: 2, unit_price: "10.25" }, { quantity: 1, unit_price: 5 }])).toBe(25.5);
  });
});

describe("toWhatsAppNumber", () => {
  it("swaps the leading 0 for the Ghana code", () => {
    expect(toWhatsAppNumber("024 123 4567", "233")).toBe("233241234567");
  });
});

describe("invoiceAmounts", () => {
  it("adds tax at the rate on top of the subtotal", () => {
    expect(invoiceAmounts([{ quantity: 2, unit_price: 50 }], 20)).toEqual({ subtotal: 100, tax: 20, total: 120 });
  });
});

describe("paymentStatus", () => {
  it("counts two half payments as income and clears the balance", () => {
    const payments = [
      { direction: "in", amount: 60, occurred_on: "2026-12-09", category: "Sales", method: "momo", provider: "mtn" },
      { direction: "in", amount: 60, occurred_on: "2026-12-10", category: "Sales", method: "cash", provider: null },
    ];
    expect(outstandingBalance(120, payments[0]?.amount ?? 0)).toBe(60);
    expect(monthSummary(payments, "2026-12").moneyIn).toBe(120);
    expect(outstandingBalance(120, 120)).toBe(0);
    expect(paymentStatus(120, 120)).toBe("paid");
  });
  it("does not offset another invoice's debt with an overpayment", () => {
    expect(outstandingBalance(100, 120) + outstandingBalance(100, 0)).toBe(100);
  });
  it("is partial when some but not all is paid", () => {
    expect(paymentStatus(120, 0)).toBe("unpaid");
    expect(paymentStatus(120, 60)).toBe("partial");
    expect(paymentStatus(120, 120)).toBe("paid");
  });
});

describe("CSV", () => {
  it("keeps notes from becoming spreadsheet formulas without changing numeric amounts", () => {
    expect(toCsv([["=1+1", -50, "-A note"]])).toBe("'=1+1,-50,'-A note");
  });
  it("escapes commas and quotes in exported data", () => {
    expect(toCsv([["Customer, Inc", 'A "receipt"', 60]])).toBe('"Customer, Inc","A ""receipt""",60');
  });
});

describe("rangeReport", () => {
  it("only counts days inside the range and groups by category", () => {
    const r = rangeReport(
      [
        { direction: "in", amount: 100, occurred_on: "2026-01-01", category: "Sales", method: "cash", provider: null },
        { direction: "in", amount: 50, occurred_on: "2026-03-31", category: "Sales", method: "momo", provider: "mtn" },
        { direction: "out", amount: 30, occurred_on: "2026-02-10", category: "Rent", method: "bank", provider: null },
        { direction: "in", amount: 999, occurred_on: "2026-04-01", category: "Sales", method: "cash", provider: null },
      ],
      "2026-01-01",
      "2026-03-31",
    );
    expect(r.profit).toBe(120);
    expect(r.income).toEqual([{ key: "Sales", amount: 150 }]);
    expect(r.byMethod.find((m) => m.key === "mtn")?.moneyIn).toBe(50);
  });
});
