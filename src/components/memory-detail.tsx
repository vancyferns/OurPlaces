"use client";

import { useEffect, useState, useCallback } from "react";
import { motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { directus, readItem, getThumbnailUrl } from "@/lib/directus";
import type { Memory } from "@/lib/directus";
import { useRequireAuth } from "@/contexts/auth-context";
import { ThreadFeed } from "@/components/thread-feed";
import { ThreadComposer } from "@/components/thread-composer";

const CATEGORY_META: Record<string, { icon: string; label: string; color: string }> = {
  school:     { icon: "🏫", label: "School",     color: "#557a4d" },
  travel:     { icon: "✈️", label: "Travel",     color: "#4d7a6e" },
  birthday:   { icon: "🎂", label: "Birthday",   color: "#8b3a2f" },
  university: { icon: "🎓", label: "University", color: "#4d5e7a" },
  everyday:   { icon: "☀️", label: "Everyday",   color: "#7a6550" },
};

type Props = { memoryId: string };

export function MemoryDetail({ memoryId }: Props) {
  const { isLoading: authLoading } = useRequireAuth();
  const [memory, setMemory] = useState<Memory | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Trigger thread to refresh after a new entry is added
  const [refreshKey, setRefreshKey] = useState(0);

  const fetchMemory = useCallback(async (attempt = 0) => {
    try {
      const data = await directus.request(
        readItem("memories", memoryId, {
          fields: [
            "id", "title", "description", "date", "category",
            "memory_color", "location_name", "cover_image", "created_by", "status",
          ],
        })
      );
      setMemory(data as Memory);
      setError(null);
    } catch (err: unknown) {
      const status = (err as { response?: { status: number } })?.response?.status;
      // Directus sometimes takes a moment to propagate newly-created items — retry once
      if (attempt === 0 && (status === 403 || status === 404)) {
        setTimeout(() => fetchMemory(1), 1200);
        return;
      }
      if (status === 403) {
        setError("You don't have permission to view this memory.");
      } else if (status === 404) {
        setError("This memory doesn't exist.");
      } else {
        setError("Couldn't load this memory. Please try again.");
      }
    } finally {
      setIsLoading(false);
    }
  }, [memoryId]);

  useEffect(() => {
    if (!authLoading) fetchMemory();
  }, [authLoading, fetchMemory]);

  const handleEntryAdded = useCallback(() => {
    setRefreshKey((k) => k + 1);
  }, []);

  // ─── Loading ──────────────────────────────────────────────────────────────

  if (isLoading || authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div
          className="w-8 h-8 rounded-full border-2 animate-spin"
          style={{ borderColor: "rgba(200,169,110,0.3)", borderTopColor: "#c8a96e" }}
          aria-label="Loading memory"
        />
      </div>
    );
  }

  if (error || !memory) {
    return (
      <div className="min-h-screen flex items-center justify-center px-6">
        <div className="text-center">
          <p className="text-5xl mb-4" aria-hidden="true">📭</p>
          <h1
            className="text-2xl mb-2"
            style={{ fontFamily: "var(--font-playfair), serif", color: "#c0b0a2" }}
          >
            {error ?? "Memory not found"}
          </h1>
          <p
            className="text-sm mb-6"
            style={{ color: "#5c4d37", fontFamily: "var(--font-inter), sans-serif" }}
          >
            If you just created this memory, it may take a moment to appear.
          </p>
          <div className="flex items-center justify-center gap-4">
            <button
              onClick={() => { setIsLoading(true); setError(null); fetchMemory(); }}
              className="text-sm px-4 py-2 rounded-lg transition-colors"
              style={{
                background: "rgba(200,169,110,0.12)",
                color: "#c8a96e",
                border: "1px solid rgba(200,169,110,0.2)",
                fontFamily: "var(--font-inter), sans-serif",
              }}
            >
              Try again ↻
            </button>
            <Link
              href="/timeline"
              className="text-sm"
              style={{ color: "#7a6650", fontFamily: "var(--font-inter), sans-serif" }}
            >
              ← Back to Timeline
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const coverFileId =
    typeof memory.cover_image === "string"
      ? memory.cover_image
      : memory.cover_image?.id ?? null;

  const coverUrl = coverFileId
    ? getThumbnailUrl(coverFileId, { width: 1200, height: 600, fit: "cover", format: "webp", quality: 85 })
    : null;

  const catMeta = CATEGORY_META[memory.category] ?? CATEGORY_META.everyday;

  const formattedDate = memory.date
    ? new Date(memory.date).toLocaleDateString("en-IN", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "";

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <main id={`memory-page-${memoryId}`} className="min-h-screen pb-36 md:pb-24">

      {/* ── Hero / Cover Image ──────────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6 }}
        className="relative w-full overflow-hidden"
        style={{ height: "min(55vh, 480px)" }}
      >
        {coverUrl ? (
          <Image
            src={coverUrl}
            alt={memory.title}
            fill
            sizes="100vw"
            priority
            className="object-cover animate-develop"
            unoptimized
          />
        ) : (
          <div
            className="w-full h-full"
            style={{
              background: `linear-gradient(135deg, #2d2419 0%, ${catMeta.color}44 100%)`,
            }}
          />
        )}

        {/* Gradient overlay */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(to bottom, rgba(26,20,16,0.15) 0%, rgba(26,20,16,0.6) 60%, rgba(26,20,16,0.95) 100%)",
          }}
        />

        {/* Back button */}
        <div className="absolute top-4 left-4 z-10">
          <Link
            href="/timeline"
            id="back-to-timeline"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm transition-colors"
            style={{
              background: "rgba(26,20,16,0.6)",
              backdropFilter: "blur(8px)",
              color: "#c0b0a2",
              fontFamily: "var(--font-inter), sans-serif",
              border: "1px solid rgba(200,169,110,0.15)",
            }}
          >
            ← Timeline
          </Link>
        </div>

        {/* Title over image */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.5 }}
          className="absolute bottom-0 left-0 right-0 px-6 pb-8 md:px-10"
        >
          <div className="flex items-center gap-2 mb-3">
            <span
              className="text-xs px-2.5 py-1 rounded-full"
              style={{
                background: "rgba(200,169,110,0.18)",
                color: "#c8a96e",
                fontFamily: "var(--font-inter), sans-serif",
              }}
            >
              {catMeta.icon} {catMeta.label}
            </span>
          </div>
          <h1
            className="text-3xl md:text-5xl leading-tight"
            style={{
              fontFamily: "var(--font-playfair), serif",
              color: "#fdf8f0",
              fontWeight: 700,
              textShadow: "0 2px 12px rgba(0,0,0,0.4)",
            }}
          >
            {memory.title}
          </h1>
        </motion.div>
      </motion.div>

      {/* ── Meta bar ─────────────────────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="px-6 md:px-10 py-4 flex flex-wrap items-center gap-4"
        style={{ borderBottom: "1px solid rgba(200,169,110,0.1)" }}
      >
        {formattedDate && (
          <span
            className="text-sm"
            style={{ color: "#7a6650", fontFamily: "var(--font-inter), sans-serif" }}
          >
            📅 {formattedDate}
          </span>
        )}
        {memory.location_name && (
          <span
            className="text-sm"
            style={{ color: "#7a6650", fontFamily: "var(--font-inter), sans-serif" }}
          >
            📍 {memory.location_name}
          </span>
        )}
      </motion.div>

      {/* ── Journal description ────────────────────────────────────────────── */}
      {memory.description && (
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
          className="px-6 md:px-10 py-8 max-w-3xl"
          aria-label="Journal entry"
        >
          <p
            className="text-lg leading-[1.85] whitespace-pre-wrap"
            style={{
              fontFamily: "var(--font-playfair), serif",
              color: "#ddd3cb",
              fontSize: "1.1rem",
            }}
          >
            {memory.description}
          </p>
        </motion.section>
      )}

      {/* ── Thread ────────────────────────────────────────────────────────── */}
      <section
        className="px-6 md:px-10 pt-2 pb-4 max-w-3xl"
        aria-label="Memory thread"
      >
        <div
          className="flex items-center gap-3 mb-6"
          style={{ borderTop: "1px solid rgba(200,169,110,0.1)", paddingTop: "24px" }}
        >
          <h2
            style={{
              fontFamily: "var(--font-playfair), serif",
              color: "#9c8878",
              fontSize: "1rem",
            }}
          >
            The Thread
          </h2>
          <div
            className="flex-1 h-px"
            style={{ background: "rgba(200,169,110,0.1)" }}
          />
        </div>

        <ThreadFeed memoryId={memoryId} refreshKey={refreshKey} />
      </section>

      {/* ── Composer (fixed bottom) ─────────────────────────────────────────── */}
      <div className="fixed bottom-0 left-0 right-0 z-40 md:bottom-0">
        <ThreadComposer memoryId={memoryId} onEntryAdded={handleEntryAdded} />
      </div>
    </main>
  );
}
