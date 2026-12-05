"use client";

import { useEffect, useState, useCallback, type FormEvent } from "react";
import { motion } from "framer-motion";
import { useRequireAuth } from "@/contexts/auth-context";
import {
  fetchFriendsData,
  addFriend,
  removeFriend,
  type DirectusUser,
} from "@/lib/directus";

export default function FriendsPage() {
  const { isLoading: authLoading } = useRequireAuth();
  const [friends, setFriends] = useState<DirectusUser[]>([]);
  const [suggestions, setSuggestions] = useState<DirectusUser[]>([]);
  const [emailInput, setEmailInput] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isBusy, setIsBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const loadFriends = useCallback(async () => {
    try {
      const data = await fetchFriendsData();
      setFriends(data.friends);
      setSuggestions(data.suggestions);
    } catch {
      setFeedback({ type: "err", text: "Couldn't load friends list." });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    let active = true;
    fetchFriendsData()
      .then((data) => {
        if (!active) return;
        setFriends(data.friends);
        setSuggestions(data.suggestions);
      })
      .catch(() => {
        if (active) setFeedback({ type: "err", text: "Couldn't load friends list." });
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authLoading]);

  async function handleAddByEmail(e: FormEvent) {
    e.preventDefault();
    if (!emailInput.trim()) return;
    setIsBusy(true);
    setFeedback(null);
    try {
      await addFriend({ email: emailInput.trim() });
      setEmailInput("");
      setFeedback({ type: "ok", text: "Friend added to your circle!" });
      await loadFriends();
    } catch (err: unknown) {
      setFeedback({
        type: "err",
        text: (err as Error)?.message || "Could not find a user with that email.",
      });
    } finally {
      setIsBusy(false);
    }
  }

  async function handleQuickAdd(userId: string) {
    setIsBusy(true);
    setFeedback(null);
    try {
      await addFriend({ userId });
      await loadFriends();
    } catch {
      setFeedback({ type: "err", text: "Failed to add friend." });
    } finally {
      setIsBusy(false);
    }
  }

  async function handleRemove(userId: string) {
    setIsBusy(true);
    setFeedback(null);
    try {
      await removeFriend(userId);
      await loadFriends();
    } catch {
      setFeedback({ type: "err", text: "Failed to remove friend." });
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <main
      id="friends-page"
      className="min-h-dvh pb-28 md:pb-16"
      style={{
        background:
          "radial-gradient(ellipse at top, rgba(200,169,110,0.06) 0%, transparent 55%), #1a1410",
      }}
    >
      <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-6 sm:pt-12">
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="mb-6 sm:mb-8">
          <h1
            className="text-3xl sm:text-5xl mb-1.5"
            style={{ fontFamily: "var(--font-playfair), serif", color: "#f0ebe6" }}
          >
            Friends
          </h1>
          <p
            className="text-sm"
            style={{ color: "#9c8878", fontFamily: "var(--font-inter), sans-serif" }}
          >
            Choose exactly which friends can see each memory and its photos.
          </p>
        </motion.div>

        {/* Add friend by email */}
        <form
          onSubmit={handleAddByEmail}
          className="rounded-2xl p-4 sm:p-5 mb-6 sm:mb-8 flex flex-col sm:flex-row gap-3"
          style={{
            background: "rgba(45,36,25,0.6)",
            border: "1px solid rgba(200,169,110,0.15)",
          }}
        >
          <input
            type="email"
            required
            value={emailInput}
            onChange={(e) => setEmailInput(e.target.value)}
            placeholder="Add a friend by email (e.g. arjun@ourplaces.app)"
            className="flex-1 rounded-xl px-4 min-h-[46px] text-base sm:text-sm outline-none"
            style={{
              background: "rgba(26,20,16,0.65)",
              border: "1px solid rgba(200,169,110,0.2)",
              color: "#f0ebe6",
              fontFamily: "var(--font-inter), sans-serif",
            }}
          />
          <button
            type="submit"
            disabled={isBusy || !emailInput.trim()}
            className="px-6 min-h-[46px] rounded-xl text-sm font-semibold transition-transform active:scale-[0.98] shrink-0"
            style={{
              background: "linear-gradient(135deg, #c8a96e, #dba462)",
              color: "#1a1410",
              fontFamily: "var(--font-inter), sans-serif",
            }}
          >
            + Add Friend
          </button>
        </form>

        {feedback && (
          <p
            className="text-xs sm:text-sm px-4 py-3 rounded-xl mb-6"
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
          >
            {feedback.text}
          </p>
        )}

        {/* Current Friends */}
        <section className="mb-8 sm:mb-10">
          <h2
            className="text-xs font-medium tracking-wider mb-3.5"
            style={{ color: "#9c8878", fontFamily: "var(--font-inter), sans-serif" }}
          >
            Your Circle · {friends.length}
          </h2>

          {isLoading || authLoading ? (
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="skeleton h-16 rounded-2xl" />
              ))}
            </div>
          ) : friends.length === 0 ? (
            <div
              className="rounded-2xl p-6 sm:p-8 text-center"
              style={{
                background: "rgba(45,36,25,0.4)",
                border: "1px solid rgba(200,169,110,0.1)",
              }}
            >
              <p
                className="text-sm"
                style={{ color: "#9c8878", fontFamily: "var(--font-inter), sans-serif" }}
              >
                No friends added yet. Add friends above so you can share specific memories with them.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {friends.map((f) => {
                const name = [f.first_name, f.last_name].filter(Boolean).join(" ") || f.email;
                return (
                  <div
                    key={f.id}
                    className="rounded-2xl p-3.5 sm:p-4 flex items-center justify-between gap-3"
                    style={{
                      background: "rgba(45,36,25,0.55)",
                      border: "1px solid rgba(200,169,110,0.12)",
                    }}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div
                        className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-semibold shrink-0"
                        style={{
                          background: "rgba(200,169,110,0.18)",
                          color: "#c8a96e",
                          fontFamily: "var(--font-inter), sans-serif",
                        }}
                      >
                        {name.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p
                          className="text-sm font-medium truncate"
                          style={{ color: "#f0ebe6", fontFamily: "var(--font-inter), sans-serif" }}
                        >
                          {name}
                        </p>
                        <p
                          className="text-xs truncate"
                          style={{ color: "#9c8878", fontFamily: "var(--font-inter), sans-serif" }}
                        >
                          {f.email}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleRemove(f.id)}
                      className="text-xs px-3.5 min-h-[44px] rounded-xl shrink-0 active:scale-95 transition-transform"
                      style={{
                        background: "rgba(192,77,51,0.14)",
                        color: "#e8917a",
                        border: "1px solid rgba(192,77,51,0.26)",
                        fontFamily: "var(--font-inter), sans-serif",
                      }}
                    >
                      Remove
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Discoverable people */}
        {suggestions.length > 0 && (
          <section>
            <h2
              className="text-xs font-medium tracking-wider mb-3.5"
              style={{ color: "#9c8878", fontFamily: "var(--font-inter), sans-serif" }}
            >
              People on Our Places
            </h2>
            <div className="space-y-3">
              {suggestions.map((u) => {
                const name = [u.first_name, u.last_name].filter(Boolean).join(" ") || u.email;
                return (
                  <div
                    key={u.id}
                    className="rounded-2xl p-3.5 sm:p-4 flex items-center justify-between gap-3"
                    style={{
                      background: "rgba(45,36,25,0.35)",
                      border: "1px solid rgba(200,169,110,0.08)",
                    }}
                  >
                    <div className="min-w-0 flex-1">
                      <p
                        className="text-sm font-medium truncate"
                        style={{ color: "#f0ebe6", fontFamily: "var(--font-inter), sans-serif" }}
                      >
                        {name}
                      </p>
                      <p
                        className="text-xs truncate"
                        style={{ color: "#9c8878", fontFamily: "var(--font-inter), sans-serif" }}
                      >
                        {u.email}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleQuickAdd(u.id)}
                      className="text-xs px-4 min-h-[44px] rounded-xl font-medium shrink-0 active:scale-95 transition-transform"
                      style={{
                        background: "rgba(200,169,110,0.14)",
                        color: "#c8a96e",
                        border: "1px solid rgba(200,169,110,0.25)",
                        fontFamily: "var(--font-inter), sans-serif",
                      }}
                    >
                      + Connect
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
