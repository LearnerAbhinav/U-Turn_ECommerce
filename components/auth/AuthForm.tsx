"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { useAuth } from "./AuthProvider";

export function AuthForm({ initialMode = "login" }: { initialMode?: "login" | "register" }) {
  const { login, register } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const rawNext = params.get("next") ?? "/account";
  const next = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/account";

  const [mode, setMode] = useState<"login" | "register">(
    params.get("mode") === "register" ? "register" : initialMode
  );
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const result =
      mode === "login"
        ? await login(email, password)
        : await register(name, email, password);
    setBusy(false);
    if (!result.ok) {
      setError(result.message ?? "Something went wrong.");
      return;
    }
    router.push(next);
    router.refresh();
  };

  const field =
    "mt-1.5 w-full min-h-[50px] rounded-xl border border-border-soft bg-cream px-4 text-base text-earth focus:border-forest focus:outline-none focus:ring-4 focus:ring-forest/15";

  return (
    <div className="mx-auto w-full max-w-md rounded-3xl border border-border-soft bg-surface p-6 shadow-sm sm:p-9">
      <div className="grid grid-cols-2 rounded-xl bg-cream-deep p-1 text-sm font-semibold">
        {(["login", "register"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => {
              setMode(m);
              setError(null);
            }}
            aria-pressed={mode === m}
            className={`min-h-[44px] rounded-lg transition-colors ${
              mode === m ? "bg-surface text-forest shadow-2xs" : "text-earth-muted"
            }`}
          >
            {m === "login" ? "Log in" : "Create account"}
          </button>
        ))}
      </div>

      <h1 className="mt-7 font-heading text-4xl font-light text-earth">
        {mode === "login" ? "Welcome back" : "Join U-Turn4Nature"}
      </h1>
      <p className="mt-1 text-sm text-earth-muted">
        {mode === "login"
          ? "Log in to see your Green Member status and prices."
          : "Create an account to track orders. Becoming a Green Member is optional."}
      </p>

      <form onSubmit={onSubmit} className="mt-5 space-y-4" noValidate>
        {mode === "register" && (
          <label className="block text-sm font-semibold text-earth">
            Full name
            <input
              className={field}
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
              required
            />
          </label>
        )}
        <label className="block text-sm font-semibold text-earth">
          Email
          <input
            className={field}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
          />
        </label>
        <label className="block text-sm font-semibold text-earth">
          Password
          <input
            className={field}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            minLength={mode === "register" ? 8 : undefined}
            required
          />
          {mode === "register" && (
            <span className="mt-1 block text-xs text-earth-muted">At least 8 characters.</span>
          )}
        </label>

        {error && (
          <p role="alert" className="rounded-xl bg-turmeric-soft px-3.5 py-2.5 text-sm font-medium text-earth">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-forest px-5 text-base font-semibold text-cream transition-colors hover:bg-forest-hover disabled:opacity-60"
        >
          {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          {mode === "login" ? "Log in" : "Create account"}
        </button>
      </form>

      <p className="mt-5 text-center text-xs text-earth-muted">
        By continuing you agree to our{" "}
        <Link href="/policies/terms" className="underline">
          Terms
        </Link>{" "}
        and{" "}
        <Link href="/policies/privacy" className="underline">
          Privacy Policy
        </Link>
        .
      </p>
    </div>
  );
}
