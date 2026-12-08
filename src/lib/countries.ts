// Country registry: adding a market is a new entry here, not a rebuild.
export type MobileMoneyProvider = { id: string; name: string };

export type Country = {
  code: string;
  name: string;
  currency: string;
  currencySymbol: string;
  locale: string;
  dialCode: string;
  mobileMoney: Array<MobileMoneyProvider>;
  /** Sales taxes added on invoices, rates in percent. */
  taxes: Array<{ name: string; rate: number }>;
};

export const COUNTRIES = {
  GH: {
    code: "GH",
    name: "Ghana",
    currency: "GHS",
    currencySymbol: "GH₵",
    locale: "en-GH",
    dialCode: "233",
    mobileMoney: [
      { id: "mtn", name: "MTN MoMo" },
      { id: "telecel", name: "Telecel Cash" },
      { id: "airteltigo", name: "AirtelTigo Money" },
    ],
    taxes: [
      { name: "VAT", rate: 15 },
      { name: "NHIL", rate: 2.5 },
      { name: "GETFund", rate: 2.5 },
    ],
  },
} satisfies Record<string, Country>;

export const DEFAULT_COUNTRY = "GH";

export function getCountry(code: string): Country {
  return Object.values(COUNTRIES).find((c) => c.code === code) ?? COUNTRIES.GH;
}

export function formatMoney(amount: number, currency: string, locale = "en-GH"): string {
  return new Intl.NumberFormat(locale, { style: "currency", currency }).format(amount);
}

/**
 * Turns a local number like 024 123 4567 into an international one for WhatsApp.
 * @param phone - number as typed
 * @param dialCode - country dial code without +
 * @returns digits only, with the dial code
 */
export function toWhatsAppNumber(phone: string, dialCode: string): string {
  const digits = phone.replaceAll(/\D/gu, "");
  if (digits.startsWith(dialCode)) {
    return digits;
  }
  if (digits.startsWith("0")) {
    return dialCode + digits.slice(1);
  }
  return digits;
}

export function totalTaxRate(country: Country): number {
  return country.taxes.reduce((s, t) => s + t.rate, 0);
}
