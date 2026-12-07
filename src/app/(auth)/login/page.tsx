"use client";

import { useState, useEffect, type FormEvent, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/contexts/auth-context";
import { motion } from "framer-motion";
import Link from "next/link";
import { KeepslyMark } from "@/components/keepsly-logo";

// ─── Inner form — needs Suspense because it calls useSearchParams ─────────────

function LoginForm() {
  const { login, isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("from") ?? "/";

  const [email, setEmail]         = useState("");
  const [password, setPassword]   = useState("");
  const [error, setError]         = useState("");
  const [isPending, setIsPending] = useState(false);

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.replace(redirectTo);
    }
  }, [isAuthenticated, isLoading, redirectTo, router]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!email || !password) return;
    setError("");
    setIsPending(true);
    try {
      await login(email, password);
      router.replace(redirectTo);
    } catch (err: unknown) {
      const msg =
        (err as { errors?: { message: string }[] })?.errors?.[0]?.message;
      setError(msg ?? "Couldn't connect to the server. Is Directus running?");
    } finally {
      setIsPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {/* Email */}
      <div>
        <label
          htmlFor="login-email"
          className="block text-sm mb-1.5"
          style={{ color: "#c0b0a2", fontFamily: "var(--font-inter), sans-serif" }}
        >
          Email
        </label>
        <input
          id="login-email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className="w-full rounded-xl px-4 min-h-[46px] text-base sm:text-sm outline-none transition-all duration-200"
          style={{
            background: "rgba(26,20,16,0.6)",
            border: "1px solid rgba(200,169,110,0.2)",
            color: "#f0ebe6",
            fontFamily: "var(--font-inter), sans-serif",
          }}
          onFocus={(e) => {
            e.currentTarget.style.borderColor = "#c8a96e";
            e.currentTarget.style.boxShadow = "0 0 0 3px rgba(200,169,110,0.12)";
          }}
          onBlur={(e) => {
            e.currentTarget.style.borderColor = "rgba(200,169,110,0.2)";
            e.currentTarget.style.boxShadow = "none";
          }}
        />
      </div>

      {/* Password */}
      <div>
        <label
          htmlFor="login-password"
          className="block text-sm mb-1.5"
          style={{ color: "#c0b0a2", fontFamily: "var(--font-inter), sans-serif" }}
        >
          Password
        </label>
        <input
          id="login-password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          className="w-full rounded-xl px-4 min-h-[46px] text-base sm:text-sm outline-none transition-all duration-200"
          style={{
            background: "rgba(26,20,16,0.6)",
            border: "1px solid rgba(200,169,110,0.2)",
            color: "#f0ebe6",
            fontFamily: "var(--font-inter), sans-serif",
          }}
          onFocus={(e) => {
            e.currentTarget.style.borderColor = "#c8a96e";
            e.currentTarget.style.boxShadow = "0 0 0 3px rgba(200,169,110,0.12)";
          }}
          onBlur={(e) => {
            e.currentTarget.style.borderColor = "rgba(200,169,110,0.2)";
            e.currentTarget.style.boxShadow = "none";
          }}
        />
      </div>

      {/* Error */}
      {error && (
        <motion.p
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-sm px-4 py-3 rounded-xl"
          style={{
            background: "rgba(192,77,51,0.12)",
            border: "1px solid rgba(192,77,51,0.25)",
            color: "#e8917a",
            fontFamily: "var(--font-inter), sans-serif",
          }}
          role="alert"
          aria-live="polite"
        >
          {error}
        </motion.p>
      )}

      {/* Submit */}
      <button
        id="login-submit-btn"
        type="submit"
        disabled={isPending || !email || !password}
        className="w-full min-h-[48px] rounded-xl font-semibold text-sm transition-transform duration-150 active:scale-[0.98] mt-2"
        style={{
          background: isPending
            ? "rgba(242,169,59,0.4)"
            : "linear-gradient(135deg, #F2A93B, #E85D3F)",
          color: "#130E0B",
          cursor: isPending ? "not-allowed" : "pointer",
        }}
      >
        {isPending ? (
          <span className="flex items-center justify-center gap-2">
            <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
            </svg>
            Signing in…
          </span>
        ) : (
          "Sign In"
        )}
      </button>

      {/* Quick switch among the 5 sample friends */}
      <div className="pt-4 mt-4" style={{ borderTop: "1px solid rgba(200,169,110,0.12)" }}>
        <p
          className="text-xs mb-2.5 text-center"
          style={{ color: "#9c8878", fontFamily: "var(--font-inter), sans-serif" }}
        >
          Quick demo sign-in (5 friends · Goa trip shared with 3)
        </p>
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap sm:justify-center gap-2">
          {[
            { name: "Maya", email: "maya@keepsly.app", tag: "owner" },
            { name: "Arjun", email: "arjun@keepsly.app", tag: "collab" },
            { name: "Zara", email: "zara@keepsly.app", tag: "viewer" },
            { name: "Kabir", email: "kabir@keepsly.app", tag: "excluded" },
            { name: "Elena", email: "elena@keepsly.app", tag: "excluded" },
          ].map((friend) => (
            <button
              key={friend.email}
              type="button"
              disabled={isPending}
              onClick={async () => {
                setError("");
                setIsPending(true);
                try {
                  await login(friend.email, "keepsly123");
                  router.replace(redirectTo);
                } catch {
                  setError("Could not sign in with demo account.");
                } finally {
                  setIsPending(false);
                }
              }}
              className="px-3 min-h-[42px] rounded-xl text-xs transition-transform active:scale-95 bg-[#130E0B]/75 border border-[#F2A93B]/20 text-[#F7F1E8]"
            >
              {friend.name} <span className="text-[#B3A293]">({friend.tag})</span>
            </button>
          ))}
        </div>
      </div>
    </form>
  );
}

// ─── Page export ──────────────────────────────────────────────────────────────

export default function LoginPage() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
    >
      <div
        className="rounded-2xl p-5 sm:p-8"
        style={{
          background: "rgba(34,25,19,0.85)",
          backdropFilter: "blur(24px)",
          WebkitBackdropFilter: "blur(24px)",
          border: "1px solid rgba(242,169,59,0.22)",
          boxShadow: "0 24px 60px rgba(0,0,0,0.55)",
        }}
      >
        <div className="flex justify-center mb-4 sm:mb-5" aria-hidden="true">
          <KeepslyMark size={52} />
        </div>

        <h1
          className="text-3xl sm:text-4xl text-center mb-1"
          style={{
            fontFamily: "var(--font-playfair), serif",
            color: "#f0ebe6",
            fontWeight: 700,
          }}
        >
          Keepsly
        </h1>
        <p
          className="text-center text-sm mb-6 sm:mb-8"
          style={{ fontFamily: "var(--font-inter), sans-serif", color: "#9c8878" }}
        >
          where every place becomes a memory
        </p>

        {/* Suspense wraps the component that uses useSearchParams */}
        <Suspense fallback={<div className="h-40 skeleton rounded-lg" />}>
          <LoginForm />
        </Suspense>

        <div className="mt-6 pt-5 text-center" style={{ borderTop: "1px solid rgba(200,169,110,0.12)" }}>
          <p
            className="text-xs mb-1.5"
            style={{ color: "#9c8878", fontFamily: "var(--font-inter), sans-serif" }}
          >
            Don&apos;t have an account yet?
          </p>
          <Link
            href="/signup"
            className="inline-flex items-center min-h-[40px] px-3 text-sm font-semibold text-[#F2A93B] hover:underline"
          >
            Create an Account
          </Link>
        </div>
      </div>
    </motion.div>
  );
}
