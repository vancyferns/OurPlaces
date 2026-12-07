"use client";

import { useEffect, useState, type FormEvent } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import { ChevronRight, Cloud } from "lucide-react";
import { useRequireAuth } from "@/contexts/auth-context";
import {
  getCloudinaryStatus,
  saveCloudinaryConfig,
  disconnectCloudinary,
  type CloudinaryStatus,
} from "@/lib/directus";

export default function StorageSettingsPage() {
  const { isLoading: authLoading } = useRequireAuth();

  const [status, setStatus] = useState<CloudinaryStatus | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const [cloudName, setCloudName] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [apiSecret, setApiSecret] = useState("");
  const [deliveryType, setDeliveryType] = useState<"authenticated" | "upload">("authenticated");

  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    if (authLoading) return;
    getCloudinaryStatus()
      .then((res) => {
        setStatus(res);
        if (res.cloudName) setCloudName(res.cloudName);
        if (res.deliveryType) setDeliveryType(res.deliveryType);
      })
      .catch(() => {
        setStatus({ configured: false });
      })
      .finally(() => setIsLoading(false));
  }, [authLoading]);

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setFeedback(null);
    setIsSaving(true);
    try {
      const updated = await saveCloudinaryConfig({
        cloudName,
        apiKey,
        apiSecret,
        deliveryType,
      });
      setStatus(updated);
      setApiSecret("");
      setFeedback({
        type: "ok",
        text: "Your Cloudinary account is connected. All your uploads will go straight to your own cloud.",
      });
    } catch (err: unknown) {
      setFeedback({
        type: "err",
        text: (err as Error)?.message || "Could not save Cloudinary settings.",
      });
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDisconnect() {
    setFeedback(null);
    setIsSaving(true);
    try {
      const updated = await disconnectCloudinary();
      setStatus(updated);
      setCloudName("");
      setApiKey("");
      setApiSecret("");
      setFeedback({
        type: "ok",
        text: "Cloudinary disconnected. New uploads will use temporary session storage until reconnected.",
      });
    } catch {
      setFeedback({ type: "err", text: "Failed to disconnect Cloudinary." });
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <main
      id="storage-settings-page"
      className="min-h-dvh pb-28 md:pb-16"
      style={{
        background:
          "radial-gradient(ellipse at top, rgba(45,149,150,0.08) 0%, transparent 55%), #130E0B",
      }}
    >
      <div className="max-w-2xl mx-auto px-4 sm:px-6 pt-6 sm:pt-10">
        <nav aria-label="Breadcrumb" className="mb-5 sm:mb-8">
          <ol
            className="flex items-center gap-2 text-sm"
            style={{ fontFamily: "var(--font-inter), sans-serif", color: "#7a6650" }}
          >
            <li>
              <Link href="/" className="inline-flex items-center min-h-[36px] hover:text-[#c8a96e] transition-colors">
                Home
              </Link>
            </li>
            <li aria-hidden="true">
              <ChevronRight className="w-3.5 h-3.5" />
            </li>
            <li style={{ color: "#c0b0a2" }}>Cloud Storage</li>
          </ol>
        </nav>

        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
          <h1
            className="text-3xl sm:text-4xl md:text-5xl mb-2"
            style={{ fontFamily: "var(--font-playfair), serif", color: "#f0ebe6", fontWeight: 700 }}
          >
            Your Cloud Storage
          </h1>
          <p
            className="text-sm mb-6 sm:mb-8 leading-relaxed"
            style={{ color: "#9c8878", fontFamily: "var(--font-inter), sans-serif" }}
          >
            You own your memories. Connect your personal Cloudinary account so photos, videos, and
            voice notes are stored in your own cloud—never on the platform server.
          </p>
        </motion.div>

        {/* Connection status banner */}
        {!isLoading && (
          <div
            className="rounded-2xl p-4 sm:p-5 mb-6 sm:mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            style={{
              background: status?.configured
                ? "rgba(85,122,77,0.14)"
                : "rgba(45,36,25,0.6)",
              border: status?.configured
                ? "1px solid rgba(115,158,105,0.3)"
                : "1px solid rgba(200,169,110,0.15)",
            }}
          >
            <div className="min-w-0 flex items-start gap-3">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                style={{
                  background: status?.configured
                    ? "rgba(85,122,77,0.25)"
                    : "rgba(242,169,59,0.14)",
                  color: status?.configured ? "#bdd2b5" : "#F2A93B",
                }}
              >
                <Cloud className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p
                  className="text-sm font-semibold break-words"
                  style={{
                    color: status?.configured ? "#bdd2b5" : "#f0ebe6",
                    fontFamily: "var(--font-inter), sans-serif",
                  }}
                >
                  {status?.configured
                    ? `Connected to Cloudinary (${status.cloudName})`
                    : "No personal cloud connected yet"}
                </p>
                <p
                  className="text-xs mt-1"
                  style={{ color: "#9c8878", fontFamily: "var(--font-inter), sans-serif" }}
                >
                  {status?.configured
                    ? `API Key ${status.apiKeyMasked} · Delivery: ${status.deliveryType}`
                    : "Connect your Cloudinary credentials below to upload directly to your account."}
                </p>
              </div>
            </div>
            {status?.configured && (
              <button
                type="button"
                onClick={handleDisconnect}
                disabled={isSaving}
                className="w-full sm:w-auto px-4 min-h-[44px] rounded-xl text-xs font-medium shrink-0"
                style={{
                  background: "rgba(192,77,51,0.16)",
                  border: "1px solid rgba(192,77,51,0.32)",
                  color: "#e8917a",
                  fontFamily: "var(--font-inter), sans-serif",
                }}
              >
                Disconnect
              </button>
            )}
          </div>
        )}

        {/* Form */}
        <form
          onSubmit={handleSave}
          className="rounded-2xl p-4 sm:p-6 space-y-5"
          style={{
            background: "rgba(45,36,25,0.6)",
            border: "1px solid rgba(200,169,110,0.15)",
          }}
        >
          <div>
            <label
              htmlFor="cld-cloud-name"
              className="block text-sm mb-1.5"
              style={{ color: "#c0b0a2", fontFamily: "var(--font-inter), sans-serif" }}
            >
              Cloud Name
            </label>
            <input
              id="cld-cloud-name"
              type="text"
              required
              value={cloudName}
              onChange={(e) => setCloudName(e.target.value)}
              placeholder="e.g. dxyz123abc"
              className="w-full rounded-xl px-4 min-h-[46px] text-base sm:text-sm outline-none"
              style={{
                background: "rgba(26,20,16,0.65)",
                border: "1px solid rgba(200,169,110,0.2)",
                color: "#f0ebe6",
                fontFamily: "var(--font-inter), sans-serif",
              }}
            />
          </div>

          <div>
            <label
              htmlFor="cld-api-key"
              className="block text-sm mb-1.5"
              style={{ color: "#c0b0a2", fontFamily: "var(--font-inter), sans-serif" }}
            >
              API Key
            </label>
            <input
              id="cld-api-key"
              type="text"
              required
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="e.g. 123456789012345"
              className="w-full rounded-xl px-4 min-h-[46px] text-base sm:text-sm outline-none"
              style={{
                background: "rgba(26,20,16,0.65)",
                border: "1px solid rgba(200,169,110,0.2)",
                color: "#f0ebe6",
                fontFamily: "var(--font-inter), sans-serif",
              }}
            />
          </div>

          <div>
            <label
              htmlFor="cld-api-secret"
              className="block text-sm mb-1.5"
              style={{ color: "#c0b0a2", fontFamily: "var(--font-inter), sans-serif" }}
            >
              API Secret
            </label>
            <input
              id="cld-api-secret"
              type="password"
              required
              value={apiSecret}
              onChange={(e) => setApiSecret(e.target.value)}
              placeholder="Encrypted on server — never shared with friends"
              className="w-full rounded-xl px-4 min-h-[46px] text-base sm:text-sm outline-none"
              style={{
                background: "rgba(26,20,16,0.65)",
                border: "1px solid rgba(200,169,110,0.2)",
                color: "#f0ebe6",
                fontFamily: "var(--font-inter), sans-serif",
              }}
            />
          </div>

          {/* Access mode */}
          <div>
            <p
              className="text-sm mb-2"
              style={{ color: "#c0b0a2", fontFamily: "var(--font-inter), sans-serif" }}
            >
              Asset Delivery Mode
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                {
                  value: "authenticated" as const,
                  title: "Authenticated (Recommended)",
                  desc: "Requires server-signed URLs so only chosen friends can load assets.",
                },
                {
                  value: "upload" as const,
                  title: "Standard Upload",
                  desc: "Direct Cloudinary URLs (simpler, but unauthenticated links are public).",
                },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setDeliveryType(opt.value)}
                  className="text-left p-4 min-h-[68px] rounded-xl transition-all active:scale-[0.99]"
                  style={{
                    background:
                      deliveryType === opt.value
                        ? "rgba(200,169,110,0.16)"
                        : "rgba(26,20,16,0.5)",
                    border:
                      deliveryType === opt.value
                        ? "1px solid rgba(200,169,110,0.45)"
                        : "1px solid rgba(200,169,110,0.14)",
                  }}
                >
                  <p
                    className="text-xs sm:text-sm font-semibold mb-1"
                    style={{
                      color: deliveryType === opt.value ? "#c8a96e" : "#f0ebe6",
                      fontFamily: "var(--font-inter), sans-serif",
                    }}
                  >
                    {opt.title}
                  </p>
                  <p
                    className="text-xs leading-relaxed"
                    style={{ color: "#9c8878", fontFamily: "var(--font-inter), sans-serif" }}
                  >
                    {opt.desc}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {feedback && (
            <p
              className="text-xs sm:text-sm px-4 py-3 rounded-xl"
              style={{
                background:
                  feedback.type === "ok" ? "rgba(85,122,77,0.15)" : "rgba(192,77,51,0.12)",
                border:
                  feedback.type === "ok"
                    ? "1px solid rgba(115,158,105,0.3)"
                    : "1px solid rgba(192,77,51,0.25)",
                color: feedback.type === "ok" ? "#bdd2b5" : "#e8917a",
                fontFamily: "var(--font-inter), sans-serif",
              }}
              role="alert"
            >
              {feedback.text}
            </p>
          )}

          <button
            type="submit"
            disabled={isSaving || !cloudName || !apiKey || !apiSecret}
            className="w-full min-h-[48px] rounded-xl font-semibold text-sm transition-transform active:scale-[0.98]"
            style={{
              background:
                cloudName && apiKey && apiSecret
                  ? "linear-gradient(135deg, #F2A93B, #E85D3F)"
                  : "rgba(242,169,59,0.22)",
              color: cloudName && apiKey && apiSecret ? "#130E0B" : "#857263",
            }}
          >
            {isSaving ? "Saving…" : "Save Cloudinary Credentials"}
          </button>
        </form>

        {/* Setup guide */}
        <div
          className="mt-6 sm:mt-8 rounded-2xl p-4 sm:p-5 text-xs space-y-2 leading-relaxed"
          style={{
            background: "rgba(45,36,25,0.35)",
            border: "1px solid rgba(200,169,110,0.1)",
            color: "#9c8878",
            fontFamily: "var(--font-inter), sans-serif",
          }}
        >
          <p className="font-semibold" style={{ color: "#f0ebe6" }}>
            Where to find your Cloudinary keys
          </p>
          <p>1. Sign in to your free Cloudinary Dashboard → Settings → Access Keys.</p>
          <p>2. Copy your Cloud Name, API Key, and API Secret into the fields above.</p>
          <p>
            3. Uploads go straight from your browser to Cloudinary via signed requests—your API
            Secret stays encrypted on the server and is never exposed to friends.
          </p>
        </div>
      </div>
    </main>
  );
}
