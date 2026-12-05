"use client";

import { useEffect, useState, useCallback } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import { directus, readItems } from "@/lib/directus";
import type { ThreadEntry } from "@/lib/directus";
import { useRequireAuth } from "@/contexts/auth-context";
import { ThreadEntryCard } from "@/components/thread-entry";

export default function FuturePage() {
  const { isLoading: authLoading } = useRequireAuth();
  const [messages, setMessages] = useState<ThreadEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchMessages = useCallback(async () => {
    try {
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
      setMessages(data as ThreadEntry[]);
    } catch {
      setError("Couldn't load future messages.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading) fetchMessages();
  }, [authLoading, fetchMessages]);

  const locked = messages.filter(
    (m) => m.unlock_date && new Date(m.unlock_date) > new Date()
  );
  const unlocked = messages.filter(
    (m) => !m.unlock_date || new Date(m.unlock_date) <= new Date()
  );

  return (
    <main
      id="future-page"
      className="min-h-screen pb-28 md:pb-12"
      style={{
        background: "radial-gradient(ellipse at top, rgba(200,169,110,0.05) 0%, transparent 50%), #1a1410",
      }}
    >
      <div className="max-w-3xl mx-auto px-6 pt-12">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-10 text-center"
        >
          <div className="text-5xl mb-4" aria-hidden="true">✉️</div>
          <h1
            className="text-4xl md:text-5xl mb-3"
            style={{ fontFamily: "var(--font-playfair), serif", color: "#f0ebe6" }}
          >
            Future Messages
          </h1>
          <p
            className="text-sm"
            style={{ color: "#7a6650", fontFamily: "var(--font-inter), sans-serif" }}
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
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="py-16 text-center"
          >
            <h2
              className="text-xl mb-2"
              style={{ fontFamily: "var(--font-playfair), serif", color: "#c0b0a2" }}
            >
              No future messages
            </h2>
            <p
              className="text-sm mb-6"
              style={{ color: "#5c4d37", fontFamily: "var(--font-inter), sans-serif" }}
            >
              Send a message to the future from any memory thread.
            </p>
            <Link
              href="/timeline"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm transition-all"
              style={{
                background: "rgba(200,169,110,0.1)",
                color: "#c8a96e",
                fontFamily: "var(--font-inter), sans-serif",
                border: "1px solid rgba(200,169,110,0.2)",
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
