import { describe, expect, it } from "vitest";
import { invoiceTotal, monthSummary } from "@/lib/money";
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
