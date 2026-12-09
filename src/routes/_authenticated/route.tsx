import { createFileRoute, Link, Outlet, redirect } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { BookOpen, FileText, LayoutDashboard, Settings, Users, Package, Receipt, ChartNoAxesCombined } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { BusinessProvider, useBusiness } from "@/hooks/use-business";
import { Button } from "@/components/ui/button";
import { BusinessForm } from "@/components/app/business-form";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (data.user === null) {
      throw redirect({ to: "/auth" });
    }
  },
  component: Layout,
});

function Layout(): ReactNode {
  return (
    <BusinessProvider>
      <Shell />
    </BusinessProvider>
  );
}

const NAV = [
  { to: "/dashboard", label: "Home", icon: LayoutDashboard },
  { to: "/transactions", label: "Money", icon: BookOpen },
  { to: "/invoices", label: "Invoices", icon: FileText },
  { to: "/settings", label: "Settings", icon: Settings },
] satisfies Array<{ to: "/dashboard" | "/transactions" | "/invoices" | "/settings"; label: string; icon: typeof BookOpen }>;

const EXTRA_NAV = [
  { to: "/customers", label: "Customers", icon: Users },
  { to: "/products", label: "Products", icon: Package },
  { to: "/bills", label: "Bills", icon: Receipt },
  { to: "/reports", label: "Reports", icon: ChartNoAxesCombined },
] satisfies Array<{ to: "/customers" | "/products" | "/bills" | "/reports"; label: string; icon: typeof BookOpen }>;

function Shell(): ReactNode {
  const { business, isLoading } = useBusiness();

  if (isLoading) {
    return <div className="flex min-h-screen items-center justify-center text-muted-foreground">Loading your books…</div>;
  }

  if (business === null) {
    return (
      <div className="mx-auto min-h-screen max-w-md px-5 py-10">
        <p className="font-display text-sm font-bold text-primary">Sika Books</p>
        <h1 className="mt-2 font-display text-3xl font-bold">Set up your books</h1>
        <p className="mt-2 text-muted-foreground">Tell us about your business. You can change this later.</p>
        <div className="mt-8">
          <BusinessForm submitLabel="Start my books" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-24 md:pb-0 md:pl-56">
      <aside className="fixed inset-y-0 left-0 hidden w-56 flex-col border-r border-border bg-card p-4 md:flex">
        <p className="px-3 py-2 font-display text-xl font-bold text-primary">Sika Books</p>
        <nav className="mt-6 space-y-1">
          {[...NAV, ...EXTRA_NAV].map((n) => (
            <Link
              key={n.to}
              to={n.to}
              className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground hover:bg-muted"
              activeProps={{ className: "bg-secondary text-foreground" }}
            >
              <n.icon className="size-4" />
              {n.label}
            </Link>
          ))}
        </nav>
      </aside>
      <main className="mx-auto max-w-3xl px-4 py-5 md:px-8 md:py-8">
        <nav aria-label="More books pages" className="mb-5 flex gap-2 overflow-x-auto border-b border-border pb-3 md:hidden">
          {EXTRA_NAV.map((n) => <Button asChild variant="ghost" size="sm" key={n.to}><Link to={n.to} activeProps={{ className: "bg-secondary" }}><n.icon className="size-4" />{n.label}</Link></Button>)}
        </nav>
        <Outlet />
      </main>
      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] md:hidden">
        {NAV.map((n) => (
          <Link
            key={n.to}
            to={n.to}
            className="flex flex-col items-center gap-1 py-2.5 text-xs font-medium text-muted-foreground"
            activeProps={{ className: "text-primary" }}
          >
            <n.icon className="size-5" />
            {n.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
