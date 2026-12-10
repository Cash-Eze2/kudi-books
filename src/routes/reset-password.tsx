import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import type { ReactNode, SyntheticEvent } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type RecoveryStatus = "checking" | "ready" | "invalid";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Choose a new password — Sika Books" },
      {
        name: "description",
        content: "Use your secure email link to choose a new Sika Books password.",
      },
      { property: "og:title", content: "Choose a new password — Sika Books" },
      {
        property: "og:description",
        content: "Use your secure email link to choose a new Sika Books password.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage(): ReactNode {
  const navigate = useNavigate();
  const [status, setStatus] = useState<RecoveryStatus>("checking");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.slice(1));
    const hasRecoveryHash = hash.get("type") === "recovery";
    let cancelled = false;
    let recoveryEventReceived = false;

    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY" && !cancelled) {
        recoveryEventReceived = true;
        setStatus("ready");
      }
    });

    if (hasRecoveryHash) {
      void (async (): Promise<void> => {
        const { data: sessionData } = await supabase.auth.getSession();
        if (cancelled) {
          return;
        }
        if (sessionData.session !== null || recoveryEventReceived) {
          setStatus("ready");
        } else {
          setStatus("invalid");
        }
      })();
    } else {
      setStatus("invalid");
    }

    return () => {
      cancelled = true;
      data.subscription.unsubscribe();
    };
  }, []);

  async function submit(e: SyntheticEvent): Promise<void> {
    e.preventDefault();
    if (password !== confirmation) {
      toast.error("Passwords do not match");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error !== null) {
      toast.error(error.message);
      return;
    }
    toast.success("Password updated. Welcome back!");
    await navigate({ to: "/dashboard", replace: true });
  }

  return (
    <div className="min-h-screen bg-hero px-5 py-10">
      <div className="mx-auto max-w-sm">
        <Link to="/" className="font-display text-2xl font-extrabold text-primary-foreground">
          Sika Books
        </Link>
        <div className="mt-8 rounded-2xl bg-card p-6 shadow-xl">
          {status === "checking" && (
            <div className="space-y-2 text-center">
              <h1 className="font-display text-xl font-bold">Checking your reset link</h1>
              <p className="text-sm text-muted-foreground">This will only take a moment.</p>
            </div>
          )}
          {status === "invalid" && (
            <div className="space-y-4 text-center">
              <h1 className="font-display text-xl font-bold">Reset link expired</h1>
              <p className="text-sm text-muted-foreground">
                This link is invalid or has already been used. Request a fresh link to continue.
              </p>
              <Button asChild className="w-full">
                <Link to="/auth">Request a new link</Link>
              </Button>
            </div>
          )}
          {status === "ready" && (
            <>
              <h1 className="font-display text-2xl font-bold">Choose a new password</h1>
              <p className="mt-2 text-sm text-muted-foreground">
                Use at least 8 characters and keep it somewhere safe.
              </p>
              <form onSubmit={(e) => void submit(e)} className="mt-5 space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="new-password">New password</Label>
                  <Input
                    id="new-password"
                    type="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                    }}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="confirm-password">Confirm new password</Label>
                  <Input
                    id="confirm-password"
                    type="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={confirmation}
                    onChange={(e) => {
                      setConfirmation(e.target.value);
                    }}
                  />
                </div>
                <Button type="submit" className="h-11 w-full" disabled={busy}>
                  {busy ? "Updating…" : "Update password"}
                </Button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
