"use client";

import dynamic from "next/dynamic";
import { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { directus, readItems, getThumbnailUrl } from "@/lib/directus";
import type { Memory } from "@/lib/directus";
import { useRequireAuth } from "@/contexts/auth-context";

// Dynamically import the map canvas to avoid SSR (mapbox-gl uses `window`)
const MapCanvas = dynamic(
  () => import("@/components/map-canvas").then((m) => ({ default: m.MapCanvas })),
  {
    ssr: false,
    loading: () => (
      <div
        className="w-full h-full flex items-center justify-center"
        style={{ background: "#1a1410" }}
        aria-live="polite"
        aria-label="Loading map"
      >
        <div className="text-center">
          <div
            className="w-10 h-10 rounded-full border-2 animate-spin mx-auto mb-3"
            style={{ borderColor: "rgba(200,169,110,0.2)", borderTopColor: "#c8a96e" }}
          />
          <p
            className="text-sm"
            style={{ color: "#7a6650", fontFamily: "var(--font-inter), sans-serif" }}
          >
            Loading map…
          </p>
        </div>
      </div>
    ),
  }
);

const CATEGORY_META: Record<string, { icon: string; label: string }> = {
  all:        { icon: "✦", label: "All" },
  everyday:   { icon: "☀️", label: "Everyday" },
  travel:     { icon: "✈️", label: "Travel" },
  birthday:   { icon: "🎂", label: "Birthday" },
  school:     { icon: "🏫", label: "School" },
  university: { icon: "🎓", label: "Uni" },
};

export function MemoryMapClient() {
  const { isLoading: authLoading } = useRequireAuth();
  const [memories, setMemories] = useState<Memory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selected, setSelected] = useState<Memory | null>(null);
  const [filter, setFilter] = useState("all");
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const fetchMemories = useCallback(async () => {
    try {
      const data = await directus.request(
        readItems("memories", {
          filter: { status: { _eq: "published" } } as Record<string, unknown>,
          fields: [
            "id", "title", "category", "location",
            "location_name", "cover_image", "date",
          ],
          limit: -1,
        })
      );
      setMemories(data as Memory[]);
    } catch {
      // silent fail — map shows empty
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading) fetchMemories();
  }, [authLoading, fetchMemories]);

  const mappedMemories = memories.filter((m) => m.location != null);
  const unmappedCount = memories.length - mappedMemories.length;

  const filtered =
    filter === "all"
      ? mappedMemories
      : mappedMemories.filter((m) => m.category === filter);

  return (
    <div
      id="map-page"
      className="relative flex"
      style={{ height: "calc(100vh - 57px)" }} // subtract nav height
    >
      {/* ── Sidebar ────────────────────────────────────────────────────────── */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.aside
            initial={{ x: -300, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -300, opacity: 0 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="relative z-10 flex-shrink-0 flex flex-col overflow-y-auto"
            style={{
              width: 280,
              background: "rgba(22,17,13,0.95)",
              backdropFilter: "blur(20px)",
              borderRight: "1px solid rgba(200,169,110,0.1)",
            }}
            aria-label="Map sidebar"
          >
            <div className="p-4">
              <h1
                className="text-xl mb-1"
                style={{ fontFamily: "var(--font-playfair), serif", color: "#f0ebe6" }}
              >
                Memory Map
              </h1>
              <p
                className="text-xs mb-4"
                style={{ color: "#5c4d37", fontFamily: "var(--font-inter), sans-serif" }}
              >
                {isLoading
                  ? "Loading…"
                  : `${filtered.length} place${filtered.length !== 1 ? "s" : ""} mapped`}
                {unmappedCount > 0 && ` · ${unmappedCount} without location`}
              </p>

              {/* Category filters */}
              <div className="flex flex-wrap gap-1.5 mb-4">
                {Object.entries(CATEGORY_META).map(([value, { icon, label }]) => (
                  <button
                    key={value}
                    id={`map-filter-${value}`}
                    onClick={() => setFilter(value)}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-full text-xs transition-all"
                    style={{
                      fontFamily: "var(--font-inter), sans-serif",
                      background:
                        filter === value
                          ? "linear-gradient(135deg, #c8a96e, #dba462)"
                          : "rgba(45,36,25,0.7)",
                      color: filter === value ? "#1a1410" : "#7a6650",
                      border: filter === value ? "1px solid transparent" : "1px solid rgba(200,169,110,0.12)",
                      fontWeight: filter === value ? 600 : 400,
                    }}
                    aria-pressed={filter === value}
                  >
                    <span aria-hidden="true">{icon}</span>
                    {label}
                  </button>
                ))}
              </div>

              {/* Selected memory card */}
              <AnimatePresence mode="wait">
                {selected && (
                  <motion.div
                    key={selected.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 8 }}
                    className="rounded-xl overflow-hidden"
                    style={{ border: "1px solid rgba(200,169,110,0.2)" }}
                  >
                    {/* Cover */}
                    {selected.cover_image && (
                      <div style={{ height: 140, overflow: "hidden", position: "relative" }}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={getThumbnailUrl(
                            typeof selected.cover_image === "string"
                              ? selected.cover_image
                              : selected.cover_image.id,
                            { width: 560, height: 280, fit: "cover", format: "webp" }
                          )}
                          alt={selected.title}
                          className="w-full h-full object-cover animate-develop"
                        />
                      </div>
                    )}
                    <div className="p-3" style={{ background: "rgba(45,36,25,0.8)" }}>
                      <p
                        className="font-semibold text-sm mb-1 truncate"
                        style={{ color: "#f0ebe6", fontFamily: "var(--font-playfair), serif" }}
                      >
                        {selected.title}
                      </p>
                      {selected.location_name && (
                        <p
                          className="text-xs mb-2"
                          style={{ color: "#7a6650", fontFamily: "var(--font-inter), sans-serif" }}
                        >
                          📍 {selected.location_name}
                        </p>
                      )}
                      <Link
                        href={`/memory/${selected.id}`}
                        id={`sidebar-open-memory-${selected.id}`}
                        className="inline-flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg transition-colors"
                        style={{
                          background: "rgba(200,169,110,0.15)",
                          color: "#c8a96e",
                          fontFamily: "var(--font-inter), sans-serif",
                          border: "1px solid rgba(200,169,110,0.2)",
                        }}
                      >
                        Open memory →
                      </Link>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {!selected && !isLoading && filtered.length === 0 && (
                <p
                  className="text-xs py-4 text-center"
                  style={{ color: "#3d3222", fontFamily: "var(--font-inter), sans-serif" }}
                >
                  No memories with location data yet.
                  <br />
                  <Link href="/memory/new" style={{ color: "#c8a96e" }}>
                    Add one →
                  </Link>
                </p>
              )}
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Sidebar toggle */}
      <button
        id="sidebar-toggle"
        onClick={() => setSidebarOpen((v) => !v)}
        className="absolute left-0 top-1/2 -translate-y-1/2 z-20 w-6 h-12 flex items-center justify-center rounded-r-lg transition-all"
        style={{
          background: "rgba(45,36,25,0.9)",
          border: "1px solid rgba(200,169,110,0.15)",
          borderLeft: "none",
          color: "#7a6650",
          left: sidebarOpen ? 280 : 0,
          transition: "left 0.3s ease",
        }}
        aria-label={sidebarOpen ? "Hide sidebar" : "Show sidebar"}
      >
        <span aria-hidden="true">{sidebarOpen ? "‹" : "›"}</span>
      </button>

      {/* ── Map canvas ─────────────────────────────────────────────────────── */}
      <div className="flex-1 relative overflow-hidden">
        <MapCanvas
          memories={filtered}
          onSelectMemory={(m) => {
            setSelected(m);
            setSidebarOpen(true);
          }}
          selectedId={selected?.id ?? null}
        />
      </div>
    </div>
  );
}
