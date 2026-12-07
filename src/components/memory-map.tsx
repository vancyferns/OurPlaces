"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight, MapPin, X } from "lucide-react";
import { directus, readItems, getThumbnailUrl } from "@/lib/directus";
import type { Memory } from "@/lib/directus";
import { useRequireAuth } from "@/contexts/auth-context";
import { CategoryIcon } from "@/components/keepsly-logo";

// Dynamically import the map canvas to avoid SSR (maplibre uses `window`)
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

const CATEGORY_META: Record<string, { label: string }> = {
  all:        { label: "All" },
  everyday:   { label: "Everyday" },
  travel:     { label: "Travel" },
  birthday:   { label: "Birthday" },
  school:     { label: "School" },
  university: { label: "Uni" },
};

export function MemoryMapClient() {
  const { isLoading: authLoading } = useRequireAuth();
  const [memories, setMemories] = useState<Memory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selected, setSelected] = useState<Memory | null>(null);
  const [filter, setFilter] = useState("all");
  const [sidebarOpen, setSidebarOpen] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    let active = true;
    directus
      .request(
        readItems("memories", {
          filter: { status: { _eq: "published" } } as Record<string, unknown>,
          fields: [
            "id", "title", "category", "location",
            "location_name", "cover_image", "date",
          ],
          limit: -1,
        })
      )
      .then((data) => {
        if (active) setMemories(data as Memory[]);
      })
      .catch(() => {
        // silent fail — map shows empty
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authLoading]);

  const mappedMemories = memories.filter((m) => m.location != null);
  const unmappedCount = memories.length - mappedMemories.length;

  const filtered =
    filter === "all"
      ? mappedMemories
      : mappedMemories.filter((m) => m.category === filter);

  return (
    <div
      id="map-page"
      className="relative flex h-[calc(100dvh-52px-62px)] md:h-[calc(100dvh-57px)] overflow-hidden"
    >
      {/* ── Desktop Sidebar (hidden on mobile so map is full-bleed) ──────── */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.aside
            initial={{ x: -300, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -300, opacity: 0 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="hidden md:flex relative z-10 flex-shrink-0 flex-col overflow-y-auto"
            style={{
              width: 280,
              background: "rgba(19,14,11,0.96)",
              backdropFilter: "blur(20px)",
              borderRight: "1px solid rgba(242,169,59,0.14)",
            }}
            aria-label="Map sidebar"
          >
            <div className="p-4">
              <h1
                className="text-xl mb-1 text-[#F7F1E8]"
                style={{ fontFamily: "var(--font-playfair), serif" }}
              >
                Memory Map
              </h1>
              <p className="text-xs mb-4 text-[#B3A293]">
                {isLoading
                  ? "Loading…"
                  : `${filtered.length} place${filtered.length !== 1 ? "s" : ""} mapped`}
                {unmappedCount > 0 && ` · ${unmappedCount} without location`}
              </p>

              {/* Category filters */}
              <div className="flex flex-wrap gap-1.5 mb-4">
                {Object.entries(CATEGORY_META).map(([value, { label }]) => (
                  <button
                    key={value}
                    type="button"
                    id={`map-filter-${value}`}
                    onClick={() => setFilter(value)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs transition-all"
                    style={{
                      background:
                        filter === value
                          ? "linear-gradient(135deg, #F2A93B, #E85D3F)"
                          : "#221913",
                      color: filter === value ? "#130E0B" : "#B3A293",
                      border:
                        filter === value
                          ? "1px solid transparent"
                          : "1px solid rgba(242,169,59,0.16)",
                      fontWeight: filter === value ? 600 : 400,
                    }}
                    aria-pressed={filter === value}
                  >
                    <CategoryIcon category={value} className="w-3.5 h-3.5" />
                    <span>{label}</span>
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
                    <div className="p-3" style={{ background: "rgba(45,36,25,0.85)" }}>
                      <p
                        className="font-semibold text-sm mb-1 truncate"
                        style={{ color: "#f0ebe6", fontFamily: "var(--font-playfair), serif" }}
                      >
                        {selected.title}
                      </p>
                      {selected.location_name && (
                        <p
                          className="flex items-center gap-1.5 text-xs mb-2.5"
                          style={{ color: "#9c8878", fontFamily: "var(--font-inter), sans-serif" }}
                        >
                          <MapPin className="w-3.5 h-3.5 text-[#F2A93B] shrink-0" aria-hidden="true" />
                          <span className="truncate">{selected.location_name}</span>
                        </p>
                      )}
                      <Link
                        href={`/memory/${selected.id}`}
                        id={`sidebar-open-memory-${selected.id}`}
                        className="inline-flex items-center justify-center gap-1.5 text-xs px-3 min-h-[40px] rounded-lg transition-colors"
                        style={{
                          background: "rgba(200,169,110,0.16)",
                          color: "#c8a96e",
                          fontFamily: "var(--font-inter), sans-serif",
                          border: "1px solid rgba(200,169,110,0.22)",
                        }}
                      >
                        <span>Open memory</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {!selected && !isLoading && filtered.length === 0 && (
                <p
                  className="text-xs py-4 text-center"
                  style={{ color: "#7a6650", fontFamily: "var(--font-inter), sans-serif" }}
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

      {/* Desktop Sidebar toggle */}
      <button
        id="sidebar-toggle"
        onClick={() => setSidebarOpen((v) => !v)}
        className="hidden md:flex absolute top-1/2 -translate-y-1/2 z-20 w-7 h-12 items-center justify-center rounded-r-lg transition-all"
        style={{
          background: "rgba(45,36,25,0.92)",
          border: "1px solid rgba(200,169,110,0.15)",
          borderLeft: "none",
          color: "#c8a96e",
          left: sidebarOpen ? 280 : 0,
          transition: "left 0.25s ease",
        }}
        aria-label={sidebarOpen ? "Hide sidebar" : "Show sidebar"}
      >
        {sidebarOpen ? (
          <ChevronLeft className="w-4 h-4" aria-hidden="true" />
        ) : (
          <ChevronRight className="w-4 h-4" aria-hidden="true" />
        )}
      </button>

      {/* ── Map canvas ─────────────────────────────────────────────────────── */}
      <div className="flex-1 relative overflow-hidden">
        {/* Mobile floating horizontal filter bar */}
        <div className="md:hidden absolute top-3 left-3 right-3 z-20 flex flex-col gap-1.5 pointer-events-none">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pointer-events-auto pb-1">
            {Object.entries(CATEGORY_META).map(([value, { label }]) => (
              <button
                key={value}
                type="button"
                onClick={() => setFilter(value)}
                className="flex items-center gap-1.5 px-3 min-h-[40px] rounded-xl text-xs whitespace-nowrap shrink-0 shadow-md"
                style={{
                  background:
                    filter === value
                      ? "linear-gradient(135deg, #F2A93B, #E85D3F)"
                      : "rgba(19,14,11,0.9)",
                  backdropFilter: "blur(12px)",
                  color: filter === value ? "#130E0B" : "#F7F1E8",
                  border:
                    filter === value
                      ? "1px solid transparent"
                      : "1px solid rgba(242,169,59,0.22)",
                  fontWeight: filter === value ? 600 : 500,
                }}
                aria-pressed={filter === value}
              >
                <CategoryIcon category={value} className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>
          {!isLoading && (
            <span
              className="self-start text-[11px] px-2.5 py-1 rounded-lg pointer-events-none"
              style={{
                background: "rgba(26,20,16,0.82)",
                color: "#c0b0a2",
                border: "1px solid rgba(200,169,110,0.14)",
              }}
            >
              {filtered.length} place{filtered.length !== 1 ? "s" : ""} mapped
            </span>
          )}
        </div>

        <MapCanvas
          memories={filtered}
          onSelectMemory={(m) => {
            setSelected(m);
            setSidebarOpen(true);
          }}
          selectedId={selected?.id ?? null}
        />

        {/* Mobile bottom preview sheet when a marker is tapped */}
        <AnimatePresence>
          {selected && (
            <motion.div
              key={`mobile-sheet-${selected.id}`}
              initial={{ y: 140, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 140, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="md:hidden absolute bottom-3 left-3 right-3 z-20 rounded-2xl p-3 flex items-center gap-3 shadow-2xl"
              style={{
                background: "rgba(26,20,16,0.95)",
                backdropFilter: "blur(18px)",
                border: "1px solid rgba(200,169,110,0.25)",
              }}
            >
              {selected.cover_image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={getThumbnailUrl(
                    typeof selected.cover_image === "string"
                      ? selected.cover_image
                      : selected.cover_image.id,
                    { width: 200, height: 200, fit: "cover", format: "webp" }
                  )}
                  alt={selected.title}
                  className="w-16 h-16 rounded-xl object-cover shrink-0"
                />
              )}
              <div className="min-w-0 flex-1">
                <p
                  className="font-semibold text-sm truncate"
                  style={{ color: "#f0ebe6", fontFamily: "var(--font-playfair), serif" }}
                >
                  {selected.title}
                </p>
                {selected.location_name && (
                  <p
                    className="text-xs truncate mb-1.5"
                    style={{ color: "#9c8878", fontFamily: "var(--font-inter), sans-serif" }}
                  >
                    {selected.location_name}
                  </p>
                )}
                <Link
                  href={`/memory/${selected.id}`}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 min-h-[40px] rounded-xl text-xs font-semibold"
                  style={{
                    background: "linear-gradient(135deg, #F2A93B, #E85D3F)",
                    color: "#130E0B",
                  }}
                >
                  <span>Open gallery</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close memory preview"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl shrink-0"
                style={{ color: "#9c8878" }}
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
