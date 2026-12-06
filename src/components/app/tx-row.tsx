import type { ReactNode } from "react";
import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import type { Transaction } from "@/hooks/use-transactions";
import { formatMoney } from '@/lib/countries';
import type { Country } from '@/lib/countries';
import { cn } from "@/lib/utils";

export function methodLabel(t: Transaction, country: Country): string {
  if (t.method === "momo") {
    return country.mobileMoney.find((p) => p.id === t.provider)?.name ?? "MoMo";
  }
  return t.method === "cash" ? "Cash" : "Bank";
}

export function TxRow({ t, country, currency, action }: { t: Transaction; country: Country; currency: string; action?: ReactNode }): ReactNode {
  const isIn = t.direction === "in";
  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)_auto_auto] items-center gap-3 py-3">
      <span
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-full",
          isIn ? "bg-success/15 text-success" : "bg-destructive/10 text-destructive",
        )}
      >
        {isIn ? <ArrowDownLeft className="size-5" /> : <ArrowUpRight className="size-5" />}
      </span>
      <div className="min-w-0">
        <p className="truncate font-medium">{t.note ?? t.category}</p>
        <p className="truncate text-xs text-muted-foreground">
          {t.category} · {methodLabel(t, country)} · {t.occurred_on}
        </p>
      </div>
      <p className={cn("shrink-0 font-semibold tabular-nums", isIn ? "text-success" : "text-destructive")}>
        {isIn ? "+" : "−"}
        {formatMoney(t.amount, currency, country.locale)}
      </p>
      {action ?? <span />}
    </li>
  );
}
