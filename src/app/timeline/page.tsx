"use client";

import { useEffect, useState, useCallback } from "react";
import { motion } from "framer-motion";
import { useRequireAuth } from "@/contexts/auth-context";
import { directus, readItems } from "@/lib/directus";
import type { Memory } from "@/lib/directus";
import { MemoryCard } from "@/components/memory-card";
import Link from "next/link";

const CATEGORIES = [
  { value: "all",        label: "All",      icon: "✦" },
  { value: "everyday",   label: "Everyday", icon: "☀️" },
  { value: "travel",     label: "Travel",   icon: "✈️" },
  { value: "birthday",   label: "Birthday", icon: "🎂" },
  { value: "school",     label: "School",   icon: "🏫" },
  { value: "university", label: "Uni",      icon: "🎓" },
];

async function loadPublishedMemories(): Promise<Memory[]> {
  const data = await directus.request(
    readItems("memories", {
      fields: [
        "id", "title", "description", "date", "category",
        "location_name", "cover_image", "created_by",
      ],
      filter: { status: { _eq: "published" } },
      sort: ["-date"],
      limit: 50,
    })
  );
  return data as Memory[];
}

export default function TimelinePage() {
  const { isLoading: authLoading } = useRequireAuth();
  const [memories, setMemories] = useState<Memory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState("all");

  const fetchMemories = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await loadPublishedMemories();
      setMemories(data);
    } catch {
      setError("Couldn't load memories. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    let active = true;
    loadPublishedMemories()
      .then((data) => {
        if (active) {
          setMemories(data);
          setError(null);
        }
      })
      .catch(() => {
        if (active) setError("Couldn't load memories. Please try again.");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authLoading]);

  const filtered = filter === "all"
    ? memories
    : memories.filter((m) => m.category === filter);

  return (
    <main
      id="timeline-page"
      className="min-h-dvh pb-24 md:pb-12"
      style={{
        background: "radial-gradient(ellipse at top, rgba(200,169,110,0.06) 0%, transparent 60%), #1a1410",
      }}
    >
      {/* Header */}
      <div className="px-4 sm:px-6 pt-6 sm:pt-10 pb-4 sm:pb-6 max-w-7xl mx-auto">
        <motion.h1
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="text-3xl sm:text-5xl md:text-6xl mb-1.5"
          style={{ fontFamily: "var(--font-playfair), serif", color: "#f0ebe6" }}
        >
          Timeline
        </motion.h1>
        <p
          className="text-xs sm:text-sm"
          style={{ color: "#9c8878", fontFamily: "var(--font-inter), sans-serif" }}
        >
          {memories.length > 0
            ? `${memories.length} accessible memor${memories.length === 1 ? "y" : "ies"}`
            : "No memories yet — add your first one!"}
        </p>
      </div>

      {/* Category filter bar — horizontally scrollable on mobile */}
      <div className="px-4 sm:px-6 pb-5 sm:pb-8 max-w-7xl mx-auto overflow-x-auto no-scrollbar">
        <div
          className="flex gap-2 w-max"
          role="tablist"
          aria-label="Filter memories by category"
        >
          {CATEGORIES.map(({ value, label, icon }) => (
            <button
              key={value}
              id={`filter-${value}`}
              role="tab"
              aria-selected={filter === value}
              onClick={() => setFilter(value)}
              className="flex items-center gap-1.5 px-3.5 min-h-[40px] rounded-xl text-xs sm:text-sm whitespace-nowrap shrink-0 transition-all duration-150 active:scale-95"
              style={{
                fontFamily: "var(--font-inter), sans-serif",
                background: filter === value
                  ? "linear-gradient(135deg, #c8a96e, #dba462)"
                  : "rgba(45,36,25,0.7)",
                color: filter === value ? "#1a1410" : "#c0b0a2",
                border: filter === value
                  ? "1px solid transparent"
                  : "1px solid rgba(200,169,110,0.16)",
                fontWeight: filter === value ? 600 : 400,
              }}
            >
              <span aria-hidden="true">{icon}</span>
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="px-4 sm:px-6 max-w-7xl mx-auto">
        {/* Loading skeleton */}
        {(isLoading || authLoading) && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="skeleton aspect-[3/4] w-full rounded-sm" />
            ))}
          </div>
        )}

        {/* Error state */}
        {error && !isLoading && (
          <div
            className="rounded-2xl p-6 sm:p-8 text-center"
            style={{ background: "rgba(45,36,25,0.5)", border: "1px solid rgba(200,169,110,0.12)" }}
          >
            <p className="text-4xl mb-3" aria-hidden="true">🔌</p>
            <p
              className="mb-2"
              style={{ color: "#c0b0a2", fontFamily: "var(--font-playfair), serif", fontSize: "1.15rem" }}
            >
              Couldn&apos;t load timeline
            </p>
            <p
              className="text-sm mb-5"
              style={{ color: "#7a6650", fontFamily: "var(--font-inter), sans-serif" }}
            >
              {error}
            </p>
            <button
              onClick={fetchMemories}
              className="px-6 min-h-[44px] rounded-xl text-sm font-medium"
              style={{
                background: "rgba(200,169,110,0.15)",
                border: "1px solid rgba(200,169,110,0.25)",
                color: "#c8a96e",
                fontFamily: "var(--font-inter), sans-serif",
              }}
            >
              Try again
            </button>
          </div>
        )}

        {/* Empty state */}
        {!isLoading && !authLoading && !error && filtered.length === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="py-16 sm:py-24 text-center"
          >
            <p className="text-5xl mb-4" aria-hidden="true">📷</p>
            <h2
              className="text-xl sm:text-2xl mb-2"
              style={{ fontFamily: "var(--font-playfair), serif", color: "#c0b0a2" }}
            >
              {filter === "all" ? "No memories yet" : `No ${filter} memories yet`}
            </h2>
            <p
              className="text-sm mb-6"
              style={{ color: "#7a6650", fontFamily: "var(--font-inter), sans-serif" }}
            >
              {filter === "all"
                ? "Create your first memory to start the archive."
                : "Try a different category, or add one!"}
            </p>
            <Link
              href="/memory/new"
              className="inline-flex items-center justify-center gap-2 px-6 min-h-[48px] rounded-xl font-semibold text-sm"
              style={{
                background: "linear-gradient(135deg, #c8a96e, #dba462)",
                color: "#1a1410",
                fontFamily: "var(--font-inter), sans-serif",
              }}
            >
              + Add a Memory
            </Link>
          </motion.div>
        )}

        {/* Responsive 2-col mobile → multi-col desktop polaroid wall */}
        {!isLoading && !authLoading && filtered.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5 sm:gap-6 pb-6 items-start">
            {filtered.map((memory, i) => (
              <MemoryCard key={memory.id} memory={memory} index={i} />
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
