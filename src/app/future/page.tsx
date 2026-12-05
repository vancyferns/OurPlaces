"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import { directus, readItems } from "@/lib/directus";
import type { ThreadEntry } from "@/lib/directus";
import { useRequireAuth } from "@/contexts/auth-context";
import { ThreadEntryCard } from "@/components/thread-entry";

async function loadFutureMessages(): Promise<ThreadEntry[]> {
  const data = await directus.request(
    readItems("thread_entries", {
      filter: { is_future_message: { _eq: true } } as Record<string, unknown>,
      fields: [
        "id", "type", "content", "photos", "voice_note",
        "created_by", "is_future_message", "unlock_date", "date_created",
        "memory_id",
      ],
      sort: ["unlock_date"],
      limit: -1,
    })
  );
  return data as ThreadEntry[];
}

export default function FuturePage() {
  const { isLoading: authLoading } = useRequireAuth();
  const [messages, setMessages] = useState<ThreadEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;
    let active = true;
    loadFutureMessages()
      .then((data) => {
        if (active) setMessages(data);
      })
      .catch(() => {
        if (active) setError("Couldn't load future messages.");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authLoading]);

  const locked = messages.filter(
    (m) => m.unlock_date && new Date(m.unlock_date) > new Date()
  );
  const unlocked = messages.filter(
    (m) => !m.unlock_date || new Date(m.unlock_date) <= new Date()
  );

  return (
    <main
      id="future-page"
      className="min-h-dvh pb-28 md:pb-12"
      style={{
        background: "radial-gradient(ellipse at top, rgba(200,169,110,0.05) 0%, transparent 50%), #1a1410",
      }}
    >
      <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 sm:mb-10 text-center"
        >
          <div className="text-4xl sm:text-5xl mb-3" aria-hidden="true">✉️</div>
          <h1
            className="text-3xl sm:text-4xl md:text-5xl mb-2"
            style={{ fontFamily: "var(--font-playfair), serif", color: "#f0ebe6" }}
          >
            Future Messages
          </h1>
          <p
            className="text-sm"
            style={{ color: "#9c8878", fontFamily: "var(--font-inter), sans-serif" }}
          >
            Messages sent to the future. Some are waiting to be read, others have arrived.
          </p>
        </motion.div>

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
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="flex gap-3">
                <div className="skeleton w-9 h-9 rounded-full flex-shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="skeleton h-4 w-24 rounded" />
                  <div className="skeleton h-16 rounded-xl" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Empty state */}
        {!isLoading && !authLoading && messages.length === 0 && !error && (
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            className="py-14 text-center"
          >
            <h2
              className="text-xl mb-2"
              style={{ fontFamily: "var(--font-playfair), serif", color: "#c0b0a2" }}
            >
              No future messages
            </h2>
            <p
              className="text-sm mb-6"
              style={{ color: "#9c8878", fontFamily: "var(--font-inter), sans-serif" }}
            >
              Send a message to the future from any memory thread.
            </p>
            <Link
              href="/timeline"
              className="inline-flex items-center justify-center gap-1.5 px-5 min-h-[44px] rounded-xl text-sm transition-all"
              style={{
                background: "rgba(200,169,110,0.12)",
                color: "#c8a96e",
                fontFamily: "var(--font-inter), sans-serif",
                border: "1px solid rgba(200,169,110,0.22)",
              }}
            >
              Explore memories →
            </Link>
          </motion.div>
        )}

        {/* Locked */}
        {!isLoading && locked.length > 0 && (
          <section className="mb-12">
            <h2
              className="text-xs uppercase tracking-widest mb-5"
              style={{ color: "#5c4d37", fontFamily: "var(--font-inter), sans-serif" }}
            >
              Arriving in the future · {locked.length}
            </h2>
            <div className="space-y-2">
              {locked.map((msg, i) => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="p-4 rounded-2xl"
                  style={{
                    background: "rgba(45,36,25,0.4)",
                    border: "1px solid rgba(200,169,110,0.1)",
                  }}
                >
                  <ThreadEntryCard entry={msg} />
                  {msg.memory_id && (
                    <div className="mt-3 pl-12">
                      <Link
                        href={`/memory/${typeof msg.memory_id === "object" ? msg.memory_id.id : msg.memory_id}`}
                        className="text-xs underline transition-colors"
                        style={{ color: "#7a6650", fontFamily: "var(--font-inter), sans-serif" }}
                      >
                        View in thread →
                      </Link>
                    </div>
                  )}
                </motion.div>
              ))}
            </div>
          </section>
        )}

        {/* Unlocked */}
        {!isLoading && unlocked.length > 0 && (
          <section>
            <h2
              className="text-xs uppercase tracking-widest mb-5"
              style={{ color: "#557a4d", fontFamily: "var(--font-inter), sans-serif" }}
            >
              Arrived · {unlocked.length}
            </h2>
            <div className="space-y-2">
              {unlocked.map((msg, i) => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="p-4 rounded-2xl"
                  style={{
                    background: "rgba(45,36,25,0.4)",
                    border: "1px solid rgba(200,169,110,0.1)",
                  }}
                >
                  <ThreadEntryCard entry={msg} />
                  {msg.memory_id && (
                    <div className="mt-3 pl-12">
                      <Link
                        href={`/memory/${typeof msg.memory_id === "object" ? msg.memory_id.id : msg.memory_id}`}
                        className="text-xs underline transition-colors"
                        style={{ color: "#7a6650", fontFamily: "var(--font-inter), sans-serif" }}
                      >
                        View in thread →
                      </Link>
                    </div>
                  )}
                </motion.div>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
