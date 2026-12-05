"use client";

import { useEffect, useState, useCallback } from "react";
import { motion } from "framer-motion";
import { useRequireAuth } from "@/contexts/auth-context";
import { directus, readItems } from "@/lib/directus";
import type { Memory } from "@/lib/directus";
import { MemoryCard } from "@/components/memory-card";
import Link from "next/link";

const CATEGORIES = [
  { value: "all",        label: "All",       icon: "✦" },
  { value: "everyday",   label: "Everyday",  icon: "☀️" },
  { value: "travel",     label: "Travel",    icon: "✈️" },
  { value: "birthday",   label: "Birthday",  icon: "🎂" },
  { value: "school",     label: "School",    icon: "🏫" },
  { value: "university", label: "Uni",       icon: "🎓" },
];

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
      setMemories(data as Memory[]);
    } catch {
      setError("Couldn't load memories. Make sure Directus is running.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading) fetchMemories();
  }, [authLoading, fetchMemories]);

  const filtered = filter === "all"
    ? memories
    : memories.filter((m) => m.category === filter);

  return (
    <main
      id="timeline-page"
      className="min-h-screen pb-28 md:pb-12"
      style={{
        background: "radial-gradient(ellipse at top, rgba(200,169,110,0.06) 0%, transparent 60%), #1a1410",
      }}
    >
      {/* Header */}
      <div className="px-6 pt-12 pb-8 max-w-7xl mx-auto">
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-5xl md:text-6xl mb-2"
          style={{ fontFamily: "var(--font-playfair), serif", color: "#f0ebe6" }}
        >
          Timeline
        </motion.h1>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="text-sm"
          style={{ color: "#7a6650", fontFamily: "var(--font-inter), sans-serif" }}
        >
          {memories.length > 0
            ? `${memories.length} shared memor${memories.length === 1 ? "y" : "ies"}`
            : "No memories yet — add your first one!"}
        </motion.p>
      </div>

      {/* Category filter pills */}
      <div className="px-6 pb-8 max-w-7xl mx-auto overflow-x-auto">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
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
              className="flex items-center gap-1.5 px-4 py-2 rounded-full text-sm whitespace-nowrap transition-all duration-200"
              style={{
                fontFamily: "var(--font-inter), sans-serif",
                background: filter === value
                  ? "linear-gradient(135deg, #c8a96e, #dba462)"
                  : "rgba(45,36,25,0.7)",
                color: filter === value ? "#1a1410" : "#9c8878",
                border: filter === value
                  ? "1px solid transparent"
                  : "1px solid rgba(200,169,110,0.15)",
                fontWeight: filter === value ? 600 : 400,
              }}
            >
              <span aria-hidden="true">{icon}</span>
              {label}
            </button>
          ))}
        </motion.div>
      </div>

      {/* Content */}
      <div className="px-6 max-w-7xl mx-auto">
        {/* Loading skeleton */}
        {(isLoading || authLoading) && (
          <div className="flex flex-wrap gap-8">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="skeleton" style={{ width: 180, height: 240, borderRadius: "2px" }} />
            ))}
          </div>
        )}

        {/* Error state */}
        {error && !isLoading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="rounded-2xl p-8 text-center"
            style={{ background: "rgba(45,36,25,0.5)", border: "1px solid rgba(200,169,110,0.1)" }}
          >
            <p className="text-4xl mb-4" aria-hidden="true">🔌</p>
            <p
              className="mb-2"
              style={{ color: "#c0b0a2", fontFamily: "var(--font-playfair), serif", fontSize: "1.2rem" }}
            >
              Couldn't reach the server
            </p>
            <p
              className="text-sm mb-6"
              style={{ color: "#5c4d37", fontFamily: "var(--font-inter), sans-serif" }}
            >
              {error}
            </p>
            <button
              onClick={fetchMemories}
              className="px-6 py-2 rounded-lg text-sm font-medium"
              style={{
                background: "rgba(200,169,110,0.15)",
                border: "1px solid rgba(200,169,110,0.25)",
                color: "#c8a96e",
                fontFamily: "var(--font-inter), sans-serif",
              }}
            >
              Try again
            </button>
          </motion.div>
        )}

        {/* Empty state */}
        {!isLoading && !authLoading && !error && filtered.length === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="py-24 text-center"
          >
            <p className="text-6xl mb-6" aria-hidden="true">📷</p>
            <h2
              className="text-2xl mb-3"
              style={{ fontFamily: "var(--font-playfair), serif", color: "#c0b0a2" }}
            >
              {filter === "all" ? "No memories yet" : `No ${filter} memories yet`}
            </h2>
            <p
              className="text-sm mb-8"
              style={{ color: "#5c4d37", fontFamily: "var(--font-inter), sans-serif" }}
            >
              {filter === "all"
                ? "Create your first memory to start the archive."
                : "Try a different category, or add one!"}
            </p>
            <Link
              href="/memory/new"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-semibold text-sm"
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

        {/* Polaroid grid */}
        {!isLoading && !authLoading && filtered.length > 0 && (
          <motion.div
            className="flex flex-wrap gap-8 pb-8"
            style={{ alignItems: "flex-start" }}
          >
            {filtered.map((memory, i) => (
              <MemoryCard key={memory.id} memory={memory} index={i} />
            ))}
          </motion.div>
        )}
      </div>
    </main>
  );
}
