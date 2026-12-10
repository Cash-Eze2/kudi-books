import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import type { SyntheticEvent, ReactNode } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type AuthMode = "signin" | "signup" | "forgot";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — Sika Books" },
      {
        name: "description",
        content: "Sign in, create your free Sika Books account, or reset your password.",
      },
      { property: "og:title", content: "Sign in — Sika Books" },
      {
        property: "og:description",
        content: "Sign in, create your free Sika Books account, or reset your password.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage(): ReactNode {
  const navigate = useNavigate();
  const [mode, setMode] = useState<AuthMode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [checkEmail, setCheckEmail] = useState(false);

  useEffect(() => {
    void (async (): Promise<void> => {
      const { data } = await supabase.auth.getSession();
      if (data.session !== null) {
        await navigate({ to: "/dashboard", replace: true });
      }
    })();
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN") {
        void navigate({ to: "/dashboard", replace: true });
      }
    });
    return () => {
      data.subscription.unsubscribe();
    };
  }, [navigate]);

  async function google(): Promise<void> {
    setBusy(true);
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin,
    });
    if (result.redirected === true) {
      return;
    }
    setBusy(false);
    if (result.error !== undefined && result.error !== null) {
      toast.error(result.error.message);
      return;
    }
    await navigate({ to: "/dashboard", replace: true });
  }

  async function submit(e: SyntheticEvent): Promise<void> {
    e.preventDefault();
    setBusy(true);
    if (mode === "forgot") {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      setBusy(false);
      if (error !== null) {
        toast.error(error.message);
        return;
      }
      setCheckEmail(true);
      return;
    }
    if (mode === "signup") {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: `${window.location.origin}/dashboard` },
      });
      setBusy(false);
      if (error !== null) {
        toast.error(error.message);
        return;
      }
      setCheckEmail(true);
      return;
    }
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error !== null) {
      toast.error(error.message);
    }
  }

  function backToSignIn(): void {
    setMode("signin");
    setCheckEmail(false);
    setPassword("");
  }

  const title =
    mode === "signin"
      ? "Welcome back"
      : mode === "signup"
        ? "Create your account"
        : "Reset your password";

  return (
    <div className="min-h-screen bg-hero px-5 py-10">
      <div className="mx-auto max-w-sm">
        <Link to="/" className="font-display text-2xl font-extrabold text-primary-foreground">
          Sika Books
        </Link>
        <div className="mt-8 rounded-2xl bg-card p-6 shadow-xl">
          {checkEmail ? (
            <div className="space-y-4 text-center">
              <h1 className="font-display text-xl font-bold">Check your email</h1>
              <p className="text-sm text-muted-foreground">
                {mode === "forgot"
                  ? `We sent a password reset link to ${email}. Open it to choose a new password.`
                  : `We sent a confirmation link to ${email}. Tap it to open your books.`}
              </p>
              <Button type="button" variant="outline" className="w-full" onClick={backToSignIn}>
                Back to sign in
              </Button>
            </div>
          ) : (
            <>
              <h1 className="font-display text-2xl font-bold">{title}</h1>
              {mode === "forgot" ? (
                <p className="mt-2 text-sm text-muted-foreground">
                  Enter your account email and we’ll send you a secure reset link.
                </p>
              ) : (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    className="mt-5 h-11 w-full border-[#747775] bg-[#FFFFFF] text-[#1F1F1F] hover:bg-[#FFFFFF]"
                    disabled={busy}
                    onClick={() => void google()}
                  >
                    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24">
                      <path
                        fill="#4285F4"
                        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                      />
                    </svg>
                    Continue with Google
                  </Button>
                  <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="h-px flex-1 bg-border" /> or with email{" "}
                    <span className="h-px flex-1 bg-border" />
                  </div>
                </>
              )}
              <form
                onSubmit={(e) => void submit(e)}
                className={mode === "forgot" ? "mt-5 space-y-4" : "space-y-4"}
              >
                <div className="space-y-1.5">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                    }}
                  />
                </div>
                {mode !== "forgot" && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-3">
                      <Label htmlFor="password">Password</Label>
                      {mode === "signin" && (
                        <button
                          type="button"
                          className="text-xs font-medium text-primary"
                          onClick={() => {
                            setMode("forgot");
                            setPassword("");
                          }}
                        >
                          Forgot password?
                        </button>
                      )}
                    </div>
                    <Input
                      id="password"
                      type="password"
                      required
                      minLength={6}
                      autoComplete={mode === "signin" ? "current-password" : "new-password"}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                      }}
                    />
                  </div>
                )}
                <Button type="submit" className="h-11 w-full" disabled={busy}>
                  {busy
                    ? "Please wait…"
                    : mode === "signin"
                      ? "Sign in"
                      : mode === "signup"
                        ? "Create account"
                        : "Send reset link"}
                </Button>
              </form>
              <button
                type="button"
                className="mt-4 w-full text-center text-sm text-primary"
                onClick={
                  mode === "forgot"
                    ? backToSignIn
                    : () => {
                        setMode(mode === "signin" ? "signup" : "signin");
                      }
                }
              >
                {mode === "signin"
                  ? "New here? Create an account"
                  : mode === "signup"
                    ? "Already have an account? Sign in"
                    : "Back to sign in"}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
