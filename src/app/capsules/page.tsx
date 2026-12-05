"use client";

import { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { directus, readItems, createItem } from "@/lib/directus";
import type { MemoryCapsule } from "@/lib/directus";
import { CapsuleCard } from "@/components/capsule-card";
import { useRequireAuth } from "@/contexts/auth-context";

async function loadCapsulesList(): Promise<MemoryCapsule[]> {
  const data = await directus.request(
    readItems("memory_capsules", {
      fields: ["id", "title", "unlock_date", "is_unlocked"],
      sort: ["unlock_date"],
      limit: 50,
    })
  );
  return data as MemoryCapsule[];
}

export default function CapsulesPage() {
  const { isLoading: authLoading } = useRequireAuth();
  const [capsules, setCapsules] = useState<MemoryCapsule[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDate, setNewDate] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  const minDate = (() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().split("T")[0];
  })();

  const fetchCapsules = useCallback(async () => {
    try {
      const data = await loadCapsulesList();
      setCapsules(data);
    } catch {
      setError("Couldn't load capsules. Is Directus running?");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    let active = true;
    loadCapsulesList()
      .then((data) => {
        if (active) setCapsules(data);
      })
      .catch(() => {
        if (active) setError("Couldn't load capsules. Is Directus running?");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authLoading]);

  async function handleCreateCapsule() {
    if (!newTitle.trim() || !newDate) return;
    setIsCreating(true);
    try {
      await directus.request(
        createItem("memory_capsules", {
          title: newTitle.trim(),
          unlock_date: new Date(newDate).toISOString(),
          is_unlocked: false,
        })
      );
      setNewTitle("");
      setNewDate("");
      setShowCreate(false);
      await fetchCapsules();
    } catch {
      setError("Couldn't create capsule.");
    } finally {
      setIsCreating(false);
    }
  }

  const locked = capsules.filter(
    (c) => !c.is_unlocked && new Date(c.unlock_date) > new Date()
  );
  const unlocked = capsules.filter(
    (c) => c.is_unlocked || new Date(c.unlock_date) <= new Date()
  );

  return (
    <main
      id="capsules-page"
      className="min-h-dvh pb-28 md:pb-12"
      style={{
        background:
          "radial-gradient(ellipse at top, rgba(192,77,51,0.07) 0%, transparent 55%), #1a1410",
      }}
    >
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 sm:pt-12">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8"
        >
          <div>
            <h1
              className="text-3xl sm:text-5xl md:text-6xl mb-1.5"
              style={{ fontFamily: "var(--font-playfair), serif", color: "#f0ebe6" }}
            >
              Capsules
            </h1>
            <p
              className="text-sm"
              style={{ color: "#9c8878", fontFamily: "var(--font-inter), sans-serif" }}
            >
              Time-locked collections waiting to be opened
            </p>
          </div>

          <button
            id="create-capsule-btn"
            onClick={() => setShowCreate((v) => !v)}
            className="w-full sm:w-auto px-5 min-h-[46px] rounded-xl text-sm font-semibold transition-transform active:scale-[0.98] shrink-0"
            style={{
              background: "linear-gradient(135deg, #c8a96e, #dba462)",
              color: "#1a1410",
              fontFamily: "var(--font-inter), sans-serif",
              boxShadow: "0 4px 16px rgba(200,169,110,0.2)",
            }}
          >
            + New Capsule
          </button>
        </motion.div>

        {/* Create capsule form */}
        <AnimatePresence>
          {showCreate && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden mb-8"
            >
              <div
                className="rounded-2xl p-4 sm:p-6"
                style={{
                  background: "rgba(45,36,25,0.7)",
                  border: "1px solid rgba(200,169,110,0.15)",
                }}
              >
                <h2
                  className="text-lg mb-4"
                  style={{
                    fontFamily: "var(--font-playfair), serif",
                    color: "#f0ebe6",
                  }}
                >
                  Seal a new capsule
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                  <div>
                    <label
                      htmlFor="capsule-title"
                      className="block text-xs mb-1.5"
                      style={{ color: "#c0b0a2", fontFamily: "var(--font-inter), sans-serif" }}
                    >
                      Capsule name
                    </label>
                    <input
                      id="capsule-title"
                      type="text"
                      maxLength={80}
                      placeholder="e.g. Senior year memories"
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      className="w-full rounded-xl px-4 min-h-[46px] text-base sm:text-sm outline-none transition-all"
                      style={{
                        background: "rgba(26,20,16,0.6)",
                        border: "1px solid rgba(200,169,110,0.18)",
                        color: "#f0ebe6",
                        fontFamily: "var(--font-inter), sans-serif",
                      }}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="capsule-date"
                      className="block text-xs mb-1.5"
                      style={{ color: "#c0b0a2", fontFamily: "var(--font-inter), sans-serif" }}
                    >
                      Unlock date (min. 1 week away)
                    </label>
                    <input
                      id="capsule-date"
                      type="date"
                      min={minDate}
                      value={newDate}
                      onChange={(e) => setNewDate(e.target.value)}
                      className="w-full rounded-xl px-4 min-h-[46px] text-base sm:text-sm outline-none"
                      style={{
                        background: "rgba(26,20,16,0.6)",
                        border: "1px solid rgba(200,169,110,0.18)",
                        color: "#f0ebe6",
                        colorScheme: "dark",
                        fontFamily: "var(--font-inter), sans-serif",
                      }}
                    />
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <button
                    id="seal-capsule-submit"
                    onClick={handleCreateCapsule}
                    disabled={!newTitle.trim() || !newDate || isCreating}
                    className="w-full sm:w-auto px-6 min-h-[46px] rounded-xl text-sm font-semibold transition-all"
                    style={{
                      background:
                        newTitle.trim() && newDate
                          ? "linear-gradient(135deg, #c8a96e, #dba462)"
                          : "rgba(200,169,110,0.2)",
                      color: newTitle.trim() && newDate ? "#1a1410" : "#5c4d37",
                      fontFamily: "var(--font-inter), sans-serif",
                      cursor: newTitle.trim() && newDate ? "pointer" : "not-allowed",
                    }}
                  >
                    {isCreating ? "Sealing…" : "🔒 Seal Capsule"}
                  </button>
                  <button
                    onClick={() => { setShowCreate(false); setNewTitle(""); setNewDate(""); }}
                    className="w-full sm:w-auto px-4 min-h-[44px] rounded-xl text-sm"
                    style={{ color: "#9c8878", fontFamily: "var(--font-inter), sans-serif" }}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Error */}
        {error && (
          <div
            className="mb-6 px-4 py-3 rounded-xl text-sm"
            style={{
              background: "rgba(192,77,51,0.1)",
              border: "1px solid rgba(192,77,51,0.2)",
              color: "#e8917a",
              fontFamily: "var(--font-inter), sans-serif",
            }}
            role="alert"
          >
            {error}
          </div>
        )}

        {/* Loading */}
        {(isLoading || authLoading) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="skeleton rounded-2xl" style={{ height: 220 }} />
            ))}
          </div>
        )}

        {/* Empty state */}
        {!isLoading && !authLoading && capsules.length === 0 && !error && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="py-24 text-center"
          >
            <p className="text-6xl mb-4" aria-hidden="true">📦</p>
            <h2
              className="text-2xl mb-2"
              style={{ fontFamily: "var(--font-playfair), serif", color: "#c0b0a2" }}
            >
              No capsules yet
            </h2>
            <p
              className="text-sm mb-6"
              style={{ color: "#5c4d37", fontFamily: "var(--font-inter), sans-serif" }}
            >
              Seal memories together. Open them years later.
            </p>
          </motion.div>
        )}

        {/* Locked capsules */}
        {!isLoading && locked.length > 0 && (
          <section className="mb-12">
            <h2
              className="text-xs uppercase tracking-widest mb-5"
              style={{ color: "#5c4d37", fontFamily: "var(--font-inter), sans-serif" }}
            >
              Waiting to be opened · {locked.length}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {locked.map((capsule, i) => (
                <CapsuleCard key={capsule.id} capsule={capsule} index={i} />
              ))}
            </div>
          </section>
        )}

        {/* Unlocked capsules */}
        {!isLoading && unlocked.length > 0 && (
          <section>
            <h2
              className="text-xs uppercase tracking-widest mb-5"
              style={{ color: "#557a4d", fontFamily: "var(--font-inter), sans-serif" }}
            >
              Opened · {unlocked.length}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {unlocked.map((capsule, i) => (
                <CapsuleCard key={capsule.id} capsule={capsule} index={i} />
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
