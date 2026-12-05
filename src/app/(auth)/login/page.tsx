"use client";

import { useState, useEffect, type FormEvent, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/contexts/auth-context";
import { motion } from "framer-motion";
import Link from "next/link";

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
            ? "rgba(200,169,110,0.4)"
            : "linear-gradient(135deg, #c8a96e, #dba462)",
          color: "#1a1410",
          fontFamily: "var(--font-inter), sans-serif",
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
            { name: "Maya", email: "maya@ourplaces.app", tag: "owner" },
            { name: "Arjun", email: "arjun@ourplaces.app", tag: "in Goa" },
            { name: "Zara", email: "zara@ourplaces.app", tag: "in Goa" },
            { name: "Kabir", email: "kabir@ourplaces.app", tag: "excluded" },
            { name: "Elena", email: "elena@ourplaces.app", tag: "excluded" },
          ].map((friend) => (
            <button
              key={friend.email}
              type="button"
              disabled={isPending}
              onClick={async () => {
                setError("");
                setIsPending(true);
                try {
                  await login(friend.email, "ourplaces123");
                  router.replace(redirectTo);
                } catch {
                  setError("Could not sign in with demo account.");
                } finally {
                  setIsPending(false);
                }
              }}
              className="px-3 min-h-[42px] rounded-xl text-xs transition-transform active:scale-95"
              style={{
                background: "rgba(26,20,16,0.65)",
                border: "1px solid rgba(200,169,110,0.18)",
                color: "#f0ebe6",
                fontFamily: "var(--font-inter), sans-serif",
              }}
            >
              {friend.name} <span style={{ color: "#9c8878" }}>({friend.tag})</span>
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
          background: "rgba(45,36,25,0.75)",
          backdropFilter: "blur(24px)",
          WebkitBackdropFilter: "blur(24px)",
          border: "1px solid rgba(200,169,110,0.18)",
          boxShadow: "0 24px 60px rgba(0,0,0,0.5)",
        }}
      >
        <div
          className="text-4xl sm:text-5xl text-center mb-4 sm:mb-6"
          aria-hidden="true"
        >
          📷
        </div>

        <h1
          className="text-3xl sm:text-4xl text-center mb-1"
          style={{
            fontFamily: "var(--font-playfair), serif",
            color: "#f0ebe6",
            fontWeight: 700,
          }}
        >
          Our Places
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
            className="inline-flex items-center min-h-[40px] px-3 text-sm font-semibold hover:underline"
            style={{ color: "#c8a96e", fontFamily: "var(--font-inter), sans-serif" }}
          >
            Create an Account
          </Link>
        </div>
      </div>
    </motion.div>
  );
}
