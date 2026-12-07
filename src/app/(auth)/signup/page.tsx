"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/auth-context";
import { motion } from "framer-motion";
import Link from "next/link";
import { KeepslyMark } from "@/components/keepsly-logo";

function SignupForm() {
  const { login } = useAuth();
  const router = useRouter();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName]   = useState("");
  const [email, setEmail]         = useState("");
  const [password, setPassword]   = useState("");
  const [error, setError]         = useState("");
  const [isPending, setIsPending] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!firstName || !lastName || !email || !password) return;
    setError("");
    setIsPending(true);

    try {
      // 1. Submit to Next.js registration api route
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password,
          first_name: firstName,
          last_name: lastName,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to create account");
      }

      // 2. Log in automatically on success
      await login(email, password);
      router.replace("/");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Registration failed. Try again.");
    } finally {
      setIsPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {/* Name fields */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label
            htmlFor="signup-firstname"
            className="block text-xs mb-1.5"
            style={{ color: "#c0b0a2", fontFamily: "var(--font-inter), sans-serif" }}
          >
            First Name
          </label>
          <input
            id="signup-firstname"
            type="text"
            required
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            placeholder="John"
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
        <div>
          <label
            htmlFor="signup-lastname"
            className="block text-xs mb-1.5"
            style={{ color: "#c0b0a2", fontFamily: "var(--font-inter), sans-serif" }}
          >
            Last Name
          </label>
          <input
            id="signup-lastname"
            type="text"
            required
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            placeholder="Doe"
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
      </div>

      {/* Email */}
      <div>
        <label
          htmlFor="signup-email"
          className="block text-xs mb-1.5"
          style={{ color: "#c0b0a2", fontFamily: "var(--font-inter), sans-serif" }}
        >
          Email
        </label>
        <input
          id="signup-email"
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
          htmlFor="signup-password"
          className="block text-xs mb-1.5"
          style={{ color: "#c0b0a2", fontFamily: "var(--font-inter), sans-serif" }}
        >
          Password
        </label>
        <input
          id="signup-password"
          type="password"
          autoComplete="new-password"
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
        id="signup-submit-btn"
        type="submit"
        disabled={isPending || !firstName || !lastName || !email || !password}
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
            Creating account…
          </span>
        ) : (
          "Create Account"
        )}
      </button>
    </form>
  );
}

export default function SignupPage() {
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
          Join Keepsly
        </h1>
        <p
          className="text-center text-sm mb-6 sm:mb-8"
          style={{ fontFamily: "var(--font-inter), sans-serif", color: "#9c8878" }}
        >
          Start archiving your group&apos;s history together
        </p>

        <SignupForm />

        <div className="mt-6 pt-5 text-center" style={{ borderTop: "1px solid rgba(200,169,110,0.12)" }}>
          <p
            className="text-xs mb-1.5"
            style={{ color: "#9c8878", fontFamily: "var(--font-inter), sans-serif" }}
          >
            Already have an account?
          </p>
          <Link
            href="/login"
            className="inline-flex items-center min-h-[40px] px-3 text-sm font-semibold text-[#F2A93B] hover:underline"
          >
            Sign In Instead
          </Link>
        </div>
      </div>
    </motion.div>
  );
}
