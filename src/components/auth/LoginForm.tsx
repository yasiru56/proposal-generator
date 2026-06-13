"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Mode = "signin" | "signup";

export function LoginForm({ redirectTo = "/dashboard" }: { redirectTo?: string }) {
  const router = useRouter();
  const supabase = createClient();

  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  // When true, the email exists but hasn't been confirmed — show a gentle
  // nudge + a "resend confirmation" button instead of a scary red error.
  const [needsConfirm, setNeedsConfirm] = useState(false);

  function callbackUrl() {
    const origin = window.location.origin;
    return `${origin}/auth/callback?next=${encodeURIComponent(redirectTo)}`;
  }

  function reset() {
    setError(null);
    setMessage(null);
    setNeedsConfirm(false);
  }

  function switchMode(next: Mode) {
    reset();
    setMode(next);
  }

  async function handlePassword(e: React.FormEvent) {
    e.preventDefault();
    reset();
    setLoading(true);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
        router.push(redirectTo);
        router.refresh();
      } else {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: callbackUrl() },
        });
        if (error) throw error;
        if (data.session) {
          // Email confirmation is off — signed in immediately.
          router.push(redirectTo);
          router.refresh();
        } else {
          // Confirmation required.
          setMessage(
            `Almost there! We've sent a confirmation link to ${email}. Open it, then come back here and sign in. (Check your spam folder too.)`,
          );
          setNeedsConfirm(true);
          setMode("signin");
        }
      }
    } catch (err) {
      const e = err as { message?: string; code?: string };
      const unconfirmed =
        e.code === "email_not_confirmed" || /not confirmed/i.test(e.message ?? "");
      if (unconfirmed) {
        // Friendly nudge instead of a red error.
        setMessage(
          "Please confirm your email before signing in — check your inbox (and spam) for the confirmation link we sent when you signed up.",
        );
        setNeedsConfirm(true);
      } else {
        setError(e.message || "Something went wrong.");
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleMagicLink() {
    reset();
    if (!email) {
      setError("Enter your email first.");
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: { emailRedirectTo: callbackUrl() },
      });
      if (error) throw error;
      setMessage("Magic link sent — check your email to sign in.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  async function resendConfirmation() {
    if (!email) {
      setError("Enter your email first.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email,
        options: { emailRedirectTo: callbackUrl() },
      });
      if (error) throw error;
      setMessage(
        `We've re-sent the confirmation email to ${email}. Check your inbox and spam folder.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not resend email.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full">
      <div className="mb-6 flex rounded-lg bg-zinc-100 p-1 text-sm font-medium">
        <button
          type="button"
          onClick={() => switchMode("signin")}
          className={`flex-1 rounded-md px-3 py-1.5 transition ${
            mode === "signin"
              ? "bg-white text-zinc-900 shadow-sm"
              : "text-zinc-500 hover:text-zinc-700"
          }`}
        >
          Sign in
        </button>
        <button
          type="button"
          onClick={() => switchMode("signup")}
          className={`flex-1 rounded-md px-3 py-1.5 transition ${
            mode === "signup"
              ? "bg-white text-zinc-900 shadow-sm"
              : "text-zinc-500 hover:text-zinc-700"
          }`}
        >
          Create account
        </button>
      </div>

      <form onSubmit={handlePassword} className="space-y-4">
        <div>
          <label className="label" htmlFor="email">
            Email
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="input"
            placeholder="you@company.com"
          />
        </div>
        <div>
          <label className="label" htmlFor="password">
            Password
          </label>
          <input
            id="password"
            type="password"
            autoComplete={mode === "signin" ? "current-password" : "new-password"}
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="input"
            placeholder="••••••••"
          />
        </div>

        {error && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}
        {message && (
          <div className="rounded-lg border border-brand-100 bg-brand-50 px-3 py-2.5 text-sm text-brand-800">
            <p>{message}</p>
            {needsConfirm && (
              <button
                type="button"
                onClick={resendConfirmation}
                disabled={loading}
                className="mt-2 font-semibold text-brand-700 underline underline-offset-2 hover:text-brand-900 disabled:opacity-50"
              >
                Resend confirmation email
              </button>
            )}
          </div>
        )}

        <button type="submit" disabled={loading} className="btn-primary w-full btn-lg">
          {loading
            ? "Please wait…"
            : mode === "signin"
              ? "Sign in"
              : "Create account"}
        </button>
      </form>

      <div className="my-5 flex items-center gap-3 text-xs text-zinc-400">
        <span className="h-px flex-1 bg-zinc-200" />
        or
        <span className="h-px flex-1 bg-zinc-200" />
      </div>

      <button
        type="button"
        onClick={handleMagicLink}
        disabled={loading}
        className="btn-secondary w-full"
      >
        Email me a magic link
      </button>
    </div>
  );
}
