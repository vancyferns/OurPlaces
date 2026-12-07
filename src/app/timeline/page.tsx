"use client";

import { useEffect, useState, useCallback } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import { Search, Camera, WifiOff, Plus } from "lucide-react";
import { useRequireAuth } from "@/contexts/auth-context";
import { directus, readItems, type Memory, type MemoryRole } from "@/lib/directus";
import { MemoryCard } from "@/components/memory-card";
import { CategoryIcon } from "@/components/keepsly-logo";

const CATEGORIES = [
  { value: "all", label: "All" },
  { value: "travel", label: "Travel" },
  { value: "everyday", label: "Everyday" },
  { value: "birthday", label: "Birthday" },
  { value: "school", label: "School" },
  { value: "university", label: "Uni" },
];

const ROLE_FILTERS: { value: "all" | MemoryRole; label: string }[] = [
  { value: "all", label: "All Galleries" },
  { value: "owner", label: "Owner" },
  { value: "collaborator", label: "Collaborating" },
  { value: "viewer", label: "Viewer" },
];

async function loadPublishedMemories(): Promise<Memory[]> {
  const data = await directus.request(
    readItems("memories", {
      filter: { status: { _eq: "published" } },
      sort: ["-date"],
      limit: 60,
    })
  );
  return data as Memory[];
}

export default function TimelinePage() {
  const { isLoading: authLoading } = useRequireAuth();
  const [memories, setMemories] = useState<Memory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [roleFilter, setRoleFilter] = useState<"all" | MemoryRole>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const fetchMemories = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await loadPublishedMemories();
      setMemories(data);
    } catch {
      setError("Couldn't load galleries. Please try again.");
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
        if (active) setError("Couldn't load galleries. Please try again.");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authLoading]);

  const query = searchQuery.trim().toLowerCase();
  const filtered = memories.filter((m) => {
    if (categoryFilter !== "all" && m.category !== categoryFilter) return false;
    if (roleFilter !== "all" && m.my_role !== roleFilter) return false;
    if (query) {
      const haystack = [m.title, m.location_name, m.description]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });

  return (
    <main
      id="timeline-page"
      className="min-h-dvh pb-24 md:pb-14"
      style={{
        background:
          "radial-gradient(ellipse at top, rgba(242,169,59,0.09) 0%, transparent 55%), #130E0B",
      }}
    >
      {/* Mobile-first compact feed header */}
      <div className="px-3.5 sm:px-6 pt-4 sm:pt-10 pb-4 max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3.5">
          <div>
            <motion.h1
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="text-2xl sm:text-5xl font-bold text-[#F7F1E8]"
              style={{ fontFamily: "var(--font-playfair), serif" }}
            >
              Social Feed
            </motion.h1>
            <p className="text-xs sm:text-sm text-[#B3A293] mt-1">
              {memories.length > 0 ? (
                <>
                  <span className="font-mono tabular-nums text-[#F7F1E8]">{memories.length}</span>{" "}
                  collaborative &amp; private galleries in your circle
                </>
              ) : (
                "No galleries yet — start a shared film roll!"
              )}
            </p>
          </div>

          <div className="relative w-full md:w-72">
            <label htmlFor="feed-search" className="sr-only">
              Search galleries
            </label>
            <Search
              className="w-4 h-4 text-[#857263] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              strokeWidth={2}
              aria-hidden="true"
            />
            <input
              id="feed-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search trips, places, notes…"
              className="w-full rounded-xl pl-10 pr-4 min-h-[44px] text-base sm:text-sm bg-[#221913] border border-[#F2A93B]/20 text-[#F7F1E8] placeholder:text-[#857263] outline-none focus:border-[#F2A93B] transition-colors"
            />
          </div>
        </div>

        {/* Category + Role Filter Bars */}
        <div className="mt-4 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
          <div className="overflow-x-auto no-scrollbar">
            <div className="flex gap-2 w-max" role="tablist" aria-label="Filter galleries by category">
              {CATEGORIES.map(({ value, label }) => {
                const active = categoryFilter === value;
                return (
                  <button
                    key={value}
                    id={`filter-${value}`}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setCategoryFilter(value)}
                    className="flex items-center gap-1.5 px-3.5 min-h-[42px] rounded-xl text-xs sm:text-sm whitespace-nowrap shrink-0 transition-all active:scale-95"
                    style={{
                      background: active
                        ? "linear-gradient(135deg, #F2A93B, #E85D3F)"
                        : "#221913",
                      color: active ? "#130E0B" : "#B3A293",
                      border: active
                        ? "1px solid transparent"
                        : "1px solid rgba(242,169,59,0.16)",
                      fontWeight: active ? 600 : 400,
                    }}
                  >
                    <CategoryIcon category={value} className="w-3.5 h-3.5" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="overflow-x-auto no-scrollbar">
            <div className="flex gap-1.5 w-max" role="tablist" aria-label="Filter galleries by access role">
              {ROLE_FILTERS.map((rf) => {
                const active = roleFilter === rf.value;
                return (
                  <button
                    key={rf.value}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setRoleFilter(rf.value)}
                    className="px-3.5 min-h-[40px] rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors active:scale-95"
                    style={{
                      background: active ? "rgba(45,149,150,0.22)" : "rgba(34,25,19,0.75)",
                      color: active ? "#85D3D4" : "#857263",
                      border: active
                        ? "1px solid rgba(45,149,150,0.45)"
                        : "1px solid rgba(242,169,59,0.12)",
                    }}
                  >
                    {rf.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Masonry Content */}
      <div className="px-3.5 sm:px-6 max-w-7xl mx-auto">
        {(isLoading || authLoading) && (
          <div className="columns-1 sm:columns-2 lg:columns-3 xl:columns-4 gap-4 sm:gap-5 space-y-4 sm:space-y-5">
            {[...Array(6)].map((_, i) => (
              <div
                key={i}
                className="skeleton w-full rounded-2xl break-inside-avoid"
                style={{ height: i % 2 === 0 ? 320 : 250 }}
              />
            ))}
          </div>
        )}

        {error && !isLoading && (
          <div className="rounded-2xl p-8 text-center bg-[#221913] border border-[#F2A93B]/15">
            <div className="w-12 h-12 rounded-2xl bg-[#E85D3F]/15 text-[#E85D3F] flex items-center justify-center mx-auto mb-3">
              <WifiOff className="w-6 h-6" strokeWidth={1.8} aria-hidden="true" />
            </div>
            <p
              className="mb-2 text-lg text-[#F7F1E8]"
              style={{ fontFamily: "var(--font-playfair), serif" }}
            >
              Couldn&apos;t load feed
            </p>
            <p className="text-sm text-[#B3A293] mb-5">{error}</p>
            <button
              type="button"
              onClick={fetchMemories}
              className="px-6 min-h-[44px] rounded-xl text-sm font-medium bg-[#F2A93B]/15 border border-[#F2A93B]/35 text-[#F2A93B]"
            >
              Try again
            </button>
          </div>
        )}

        {!isLoading && !authLoading && !error && filtered.length === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            className="py-16 sm:py-24 text-center"
          >
            <div className="w-14 h-14 rounded-2xl bg-[#F2A93B]/15 text-[#F2A93B] flex items-center justify-center mx-auto mb-4">
              <Camera className="w-7 h-7" strokeWidth={1.8} aria-hidden="true" />
            </div>
            <h2
              className="text-xl sm:text-2xl mb-2 text-[#F7F1E8]"
              style={{ fontFamily: "var(--font-playfair), serif" }}
            >
              No matching galleries
            </h2>
            <p className="text-sm text-[#B3A293] mb-6">
              Adjust your filters or start a new collaborative trip gallery.
            </p>
            <Link
              href="/memory/new"
              className="inline-flex items-center justify-center gap-1.5 px-6 min-h-[48px] rounded-xl font-semibold text-sm"
              style={{
                background: "linear-gradient(135deg, #F2A93B, #E85D3F)",
                color: "#130E0B",
              }}
            >
              <Plus className="w-4 h-4" strokeWidth={2.5} aria-hidden="true" />
              <span>New Gallery</span>
            </Link>
          </motion.div>
        )}

        {!isLoading && !authLoading && filtered.length > 0 && (
          <div className="columns-1 sm:columns-2 lg:columns-3 xl:columns-4 gap-4 sm:gap-5 space-y-4 sm:space-y-5 pb-6">
            {filtered.map((memory, i) => (
              <div key={memory.id} className="break-inside-avoid">
                <MemoryCard memory={memory} index={i} />
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
