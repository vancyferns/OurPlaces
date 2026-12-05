"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/auth-context";
import { motion } from "framer-motion";
import Link from "next/link";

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
    } catch (err: any) {
      setError(err?.message || "Registration failed. Try again.");
    } finally {
      setIsPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {/* Name fields */}
      <div className="grid grid-cols-2 gap-3">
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
            className="w-full rounded-lg px-3 py-2.5 text-sm outline-none transition-all duration-200"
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
            className="w-full rounded-lg px-3 py-2.5 text-sm outline-none transition-all duration-200"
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
          className="w-full rounded-lg px-4 py-3 text-sm outline-none transition-all duration-200"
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
          className="w-full rounded-lg px-4 py-3 text-sm outline-none transition-all duration-200"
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
          className="text-sm px-4 py-3 rounded-lg"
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
        className="w-full py-3 rounded-lg font-semibold text-sm transition-all duration-200 mt-2"
        style={{
          background: isPending
            ? "rgba(200,169,110,0.4)"
            : "linear-gradient(135deg, #c8a96e, #dba462)",
          color: "#1a1410",
          fontFamily: "var(--font-inter), sans-serif",
          cursor: isPending ? "not-allowed" : "pointer",
        }}
        onMouseEnter={(e) => {
          if (!isPending) e.currentTarget.style.transform = "translateY(-1px)";
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.transform = "translateY(0)";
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
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
    >
      <div
        className="rounded-2xl p-8"
        style={{
          background: "rgba(45,36,25,0.75)",
          backdropFilter: "blur(24px)",
          WebkitBackdropFilter: "blur(24px)",
          border: "1px solid rgba(200,169,110,0.18)",
          boxShadow: "0 24px 60px rgba(0,0,0,0.5)",
        }}
      >
        {/* Icon */}
        <motion.div
          initial={{ scale: 0.7, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.15, type: "spring", stiffness: 200 }}
          className="text-5xl text-center mb-6"
          aria-hidden="true"
        >
          ✍️
        </motion.div>

        <h1
          className="text-4xl text-center mb-1"
          style={{
            fontFamily: "var(--font-playfair), serif",
            color: "#f0ebe6",
            fontWeight: 700,
          }}
        >
          Join Our Places
        </h1>
        <p
          className="text-center text-sm mb-8"
          style={{ fontFamily: "var(--font-inter), sans-serif", color: "#9c8878" }}
        >
          Start archiving your group's history together
        </p>

        <SignupForm />

        <div className="mt-6 pt-6 text-center" style={{ borderTop: "1px solid rgba(200,169,110,0.12)" }}>
          <p
            className="text-xs mb-2"
            style={{ color: "#7a6650", fontFamily: "var(--font-inter), sans-serif" }}
          >
            Already have an account?
          </p>
          <Link
            href="/login"
            className="text-sm font-semibold hover:underline"
            style={{ color: "#c8a96e", fontFamily: "var(--font-inter), sans-serif" }}
          >
            Sign In Instead
          </Link>
        </div>
      </div>
    </motion.div>
  );
}
