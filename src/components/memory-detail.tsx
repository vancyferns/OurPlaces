"use client";

import { useEffect, useState, useCallback } from "react";
import { motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import {
  directus,
  readItem,
  getThumbnailUrl,
  fetchFriendsData,
  updateMemoryAccess,
  type Memory,
  type DirectusUser,
  type VisibilityMode,
} from "@/lib/directus";
import { useRequireAuth, useAuth } from "@/contexts/auth-context";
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
  const { user } = useAuth();
  const [memory, setMemory] = useState<Memory | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Trigger thread to refresh after a new entry is added
  const [refreshKey, setRefreshKey] = useState(0);

  // Access management state (for memory owner)
  const [showAccessPanel, setShowAccessPanel] = useState(false);
  const [friends, setFriends] = useState<DirectusUser[]>([]);
  const [editVisibility, setEditVisibility] = useState<VisibilityMode>("selected_friends");
  const [editSharedWith, setEditSharedWith] = useState<string[]>([]);
  const [isSavingAccess, setIsSavingAccess] = useState(false);

  const fetchMemory = useCallback(async () => {
    for (let attempt = 0; attempt < 2; attempt++) {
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
        setIsLoading(false);
        return;
      } catch (err: unknown) {
        const status = (err as { response?: { status: number } })?.response?.status;
        if (attempt === 0 && (status === 403 || status === 404)) {
          await new Promise((resolve) => setTimeout(resolve, 1200));
          continue;
        }
        if (status === 403) {
          setError("You don't have permission to view this memory.");
        } else if (status === 404) {
          setError("This memory doesn't exist.");
        } else {
          setError("Couldn't load this memory. Please try again.");
        }
        setIsLoading(false);
        return;
      }
    }
  }, [memoryId]);

  useEffect(() => {
    if (authLoading) return;
    const timer = setTimeout(() => {
      void fetchMemory();
    }, 0);
    return () => clearTimeout(timer);
  }, [authLoading, fetchMemory]);

  useEffect(() => {
    if (!authLoading) {
      fetchFriendsData()
        .then((res) => setFriends(res.friends))
        .catch(() => {});
    }
  }, [authLoading]);

  const handleEntryAdded = useCallback(() => {
    setRefreshKey((k) => k + 1);
  }, []);

  async function handleSaveAccess() {
    if (!memory) return;
    setIsSavingAccess(true);
    try {
      const updated = await updateMemoryAccess(memory.id, {
        visibility: editVisibility,
        shared_with: editVisibility === "selected_friends" ? editSharedWith : [],
      });
      setMemory(updated);
      setShowAccessPanel(false);
    } catch {
      // ignore
    } finally {
      setIsSavingAccess(false);
    }
  }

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
    <main id={`memory-page-${memoryId}`} className="min-h-dvh pb-28 md:pb-24">

      {/* ── Hero / Cover Image ──────────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.45 }}
        className="relative w-full overflow-hidden h-[38dvh] min-h-[240px] max-h-[440px]"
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

        {/* Measured gradient overlay */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(to bottom, rgba(26,20,16,0.2) 0%, rgba(26,20,16,0.62) 60%, rgba(26,20,16,0.96) 100%)",
          }}
        />

        {/* Back button */}
        <div className="absolute top-3 left-3 sm:top-4 sm:left-4 z-10">
          <Link
            href="/timeline"
            id="back-to-timeline"
            className="inline-flex items-center gap-1.5 px-3.5 min-h-[40px] rounded-xl text-xs sm:text-sm transition-colors active:scale-95"
            style={{
              background: "rgba(26,20,16,0.72)",
              backdropFilter: "blur(8px)",
              color: "#f0ebe6",
              fontFamily: "var(--font-inter), sans-serif",
              border: "1px solid rgba(200,169,110,0.22)",
            }}
          >
            ← Timeline
          </Link>
        </div>

        {/* Title over image */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.12, duration: 0.4 }}
          className="absolute bottom-0 left-0 right-0 px-4 sm:px-6 md:px-10 pb-5 sm:pb-8"
        >
          <p
            className="text-xs font-medium mb-1.5"
            style={{ color: "#c8a96e", fontFamily: "var(--font-inter), sans-serif" }}
          >
            {catMeta.icon} {catMeta.label}
          </p>
          <h1
            className="text-2xl sm:text-4xl md:text-5xl leading-tight"
            style={{
              fontFamily: "var(--font-playfair), serif",
              color: "#fdf8f0",
              fontWeight: 700,
              textShadow: "0 2px 12px rgba(0,0,0,0.45)",
            }}
          >
            {memory.title}
          </h1>
        </motion.div>
      </motion.div>

      {/* ── Meta bar (unboxed clean metadata + 44px Manage Access CTA) ───────── */}
      <div
        className="px-4 sm:px-6 md:px-10 py-3.5 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        style={{ borderBottom: "1px solid rgba(200,169,110,0.12)" }}
      >
        <div
          className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-sm"
          style={{ color: "#9c8878", fontFamily: "var(--font-inter), sans-serif" }}
        >
          {formattedDate && <span>{formattedDate}</span>}
          {formattedDate && memory.location_name && <span aria-hidden="true">·</span>}
          {memory.location_name && <span>{memory.location_name}</span>}
          <span aria-hidden="true">·</span>
          <span style={{ color: "#c8a96e" }}>
            {memory.visibility === "private"
              ? "🔒 Only creator"
              : memory.visibility === "all_friends"
              ? "🌍 All friends"
              : `👥 Shared with ${
                  Array.isArray(memory.tagged_friends) && memory.tagged_friends.length > 0
                    ? memory.tagged_friends
                        .map((f) => (typeof f === "object" ? f.first_name || f.email : f))
                        .join(", ")
                    : "only creator"
                }`}
          </span>
        </div>

        {user &&
          (typeof memory.created_by === "object" ? memory.created_by?.id : memory.created_by) ===
            user.id && (
            <button
              type="button"
              onClick={() => {
                if (!showAccessPanel) {
                  setEditVisibility(memory.visibility ?? "selected_friends");
                  setEditSharedWith(Array.isArray(memory.shared_with) ? memory.shared_with : []);
                }
                setShowAccessPanel((v) => !v);
              }}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 text-xs sm:text-sm px-4 min-h-[44px] rounded-xl font-medium transition-transform active:scale-[0.98] shrink-0"
              style={{
                background: "rgba(200,169,110,0.14)",
                border: "1px solid rgba(200,169,110,0.28)",
                color: "#c8a96e",
                fontFamily: "var(--font-inter), sans-serif",
              }}
            >
              🔐 {showAccessPanel ? "Close Access" : "Manage Access"}
            </button>
          )}
      </div>

      {/* ── Owner Manage Access Drawer ──────────────────────────────────────── */}
      {showAccessPanel && (
        <div
          className="px-4 sm:px-6 md:px-10 py-5"
          style={{
            background: "rgba(45,36,25,0.6)",
            borderBottom: "1px solid rgba(200,169,110,0.14)",
          }}
        >
          <p
            className="text-xs font-medium mb-3"
            style={{ color: "#c0b0a2", fontFamily: "var(--font-inter), sans-serif" }}
          >
            Control who can view this memory &amp; its photos
          </p>
          <div className="grid grid-cols-1 sm:flex sm:flex-wrap gap-2 mb-4">
            {[
              { value: "selected_friends" as const, label: "👥 Selected Friends" },
              { value: "all_friends" as const, label: "🌍 All Friends" },
              { value: "private" as const, label: "🔒 Only Me" },
            ].map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setEditVisibility(opt.value)}
                className="px-4 min-h-[44px] rounded-xl text-xs sm:text-sm font-medium transition-colors"
                style={{
                  background:
                    editVisibility === opt.value
                      ? "linear-gradient(135deg, #c8a96e, #dba462)"
                      : "rgba(26,20,16,0.65)",
                  color: editVisibility === opt.value ? "#1a1410" : "#c0b0a2",
                  border: "1px solid rgba(200,169,110,0.2)",
                  fontFamily: "var(--font-inter), sans-serif",
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {editVisibility === "selected_friends" && (
            <div className="flex flex-wrap gap-2 mb-4">
              {friends.map((f) => {
                const selected = editSharedWith.includes(f.id);
                const name = [f.first_name, f.last_name].filter(Boolean).join(" ") || f.email;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() =>
                      setEditSharedWith((prev) =>
                        prev.includes(f.id) ? prev.filter((x) => x !== f.id) : [...prev, f.id]
                      )
                    }
                    className="px-3.5 min-h-[42px] rounded-xl text-xs sm:text-sm"
                    style={{
                      background: selected ? "rgba(85,122,77,0.3)" : "rgba(26,20,16,0.55)",
                      border: selected
                        ? "1px solid rgba(115,158,105,0.6)"
                        : "1px solid rgba(200,169,110,0.18)",
                      color: selected ? "#dde8d9" : "#c0b0a2",
                      fontFamily: "var(--font-inter), sans-serif",
                    }}
                  >
                    {selected ? "✓ " : "+ "}
                    {name}
                  </button>
                );
              })}
            </div>
          )}

          <button
            type="button"
            disabled={isSavingAccess}
            onClick={handleSaveAccess}
            className="w-full sm:w-auto px-6 min-h-[46px] rounded-xl text-sm font-semibold active:scale-[0.98] transition-transform"
            style={{
              background: "linear-gradient(135deg, #c8a96e, #dba462)",
              color: "#1a1410",
              fontFamily: "var(--font-inter), sans-serif",
            }}
          >
            {isSavingAccess ? "Updating…" : "Save Permissions"}
          </button>
        </div>
      )}

      {/* ── Journal description ────────────────────────────────────────────── */}
      {memory.description && (
        <section
          className="px-4 sm:px-6 md:px-10 py-6 sm:py-8 max-w-3xl"
          aria-label="Journal entry"
        >
          <p
            className="text-base sm:text-lg leading-[1.8] whitespace-pre-wrap"
            style={{
              fontFamily: "var(--font-playfair), serif",
              color: "#ddd3cb",
            }}
          >
            {memory.description}
          </p>
        </section>
      )}

      {/* ── Thread ────────────────────────────────────────────────────────── */}
      <section
        className="px-4 sm:px-6 md:px-10 pt-2 pb-4 max-w-3xl"
        aria-label="Memory thread"
      >
        <div
          className="flex items-center gap-3 mb-5"
          style={{ borderTop: "1px solid rgba(200,169,110,0.1)", paddingTop: "20px" }}
        >
          <h2
            style={{
              fontFamily: "var(--font-playfair), serif",
              color: "#c0b0a2",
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

      {/* ── Composer (fixed bottom thumb bar) ───────────────────────────────── */}
      <div className="fixed bottom-0 left-0 right-0 z-40">
        <ThreadComposer
          memoryId={memoryId}
          onEntryAdded={handleEntryAdded}
          audienceUsers={
            memory.visibility === "selected_friends" && Array.isArray(memory.tagged_friends)
              ? memory.tagged_friends.filter(
                  (f): f is DirectusUser => typeof f === "object" && f !== null
                )
              : friends
          }
        />
      </div>
    </main>
  );
}
