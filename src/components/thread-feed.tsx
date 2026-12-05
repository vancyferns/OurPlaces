"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { directus, createRealtimeClient, readItems } from "@/lib/directus";
import type { ThreadEntry } from "@/lib/directus";
import { ThreadEntryCard } from "@/components/thread-entry";

type Props = {
  memoryId: string;
  /** Increment to trigger a re-fetch after adding a new entry */
  refreshKey?: number;
};

export function ThreadFeed({ memoryId, refreshKey = 0 }: Props) {
  const [entries, setEntries] = useState<ThreadEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const unsubscribeRef = useRef<(() => void) | undefined>(undefined);

  // Auto-scroll to bottom on new entries
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [entries.length]);

  const fetchEntries = useCallback(async () => {
    try {
      const data = await directus.request(
        readItems("thread_entries", {
          filter: { memory_id: { _eq: memoryId } } as Record<string, unknown>,
          sort: ["date_created"],
          fields: [
            "id",
            "type",
            "content",
            "photos",
            "voice_note",
            "sticky_color",
            "created_by",
            "is_future_message",
            "unlock_date",
            "date_created",
          ],
          limit: -1,
        })
      );
      setEntries(data as ThreadEntry[]);
    } catch {
      setError("Couldn't load thread entries.");
    } finally {
      setIsLoading(false);
    }
  }, [memoryId]);

  // Re-fetch when a new entry is added (refreshKey changes)
  useEffect(() => {
    if (refreshKey > 0) {
      fetchEntries();
    }
  }, [refreshKey, fetchEntries]);

  // Initial fetch + WebSocket subscription
  useEffect(() => {
    let isActive = true;
    setIsLoading(true);
    setError(null);

    // 1. Fetch existing entries
    fetchEntries();

    // 2. Set up real-time subscription
    const rtClient = createRealtimeClient();

    async function setupWebSocket() {
      try {
        await rtClient.connect();
        if (!isActive) return;
        setIsConnected(true);

        const result = await rtClient.subscribe("thread_entries", {
          event: "create",
          query: {
            filter: { memory_id: { _eq: memoryId } } as Record<string, unknown>,
            fields: [
              "id", "type", "content", "photos", "voice_note",
              "sticky_color", "created_by", "is_future_message", "unlock_date", "date_created",
            ],
          },
        });

        const { subscription, unsubscribe } = result as {
          subscription: AsyncIterable<{ data?: ThreadEntry[] }>;
          unsubscribe: () => void;
        };

        unsubscribeRef.current = unsubscribe;

        for await (const message of subscription) {
          if (!isActive) break;
          if (message?.data) {
            const incoming = Array.isArray(message.data)
              ? (message.data as ThreadEntry[])
              : [message.data as ThreadEntry];
            setEntries((prev) => {
              // Deduplicate by ID
              const ids = new Set(prev.map((e) => e.id));
              const novel = incoming.filter((e) => !ids.has(e.id));
              return novel.length > 0 ? [...prev, ...novel] : prev;
            });
          }
        }
      } catch {
        // WebSocket failed — app still works, just without real-time
        if (isActive) setIsConnected(false);
      }
    }

    setupWebSocket();

    return () => {
      isActive = false;
      unsubscribeRef.current?.();
    };
  }, [memoryId, fetchEntries]);

  // ─── Render ──────────────────────────────────────────────────────────────

  if (isLoading) {
    return (
      <div className="space-y-4 py-4">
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
    );
  }

  return (
    <div className="relative">
      {/* Real-time indicator */}
      <div className="flex items-center justify-end mb-4 gap-1.5">
        <div
          className={`w-2 h-2 rounded-full ${isConnected ? "animate-pulse" : ""}`}
          style={{ background: isConnected ? "#557a4d" : "#5c4d37" }}
          title={isConnected ? "Real-time: connected" : "Real-time: offline"}
          aria-label={isConnected ? "Real-time connected" : "Real-time disconnected"}
        />
        <span
          className="text-xs"
          style={{ color: "#5c4d37", fontFamily: "var(--font-inter), sans-serif" }}
        >
          {isConnected ? "live" : "offline"}
        </span>
      </div>

      {/* Empty thread */}
      {entries.length === 0 && !error && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="py-16 text-center"
        >
          <p className="text-4xl mb-4" aria-hidden="true">💬</p>
          <p
            className="text-base"
            style={{
              fontFamily: "var(--font-playfair), serif",
              color: "#7a6650",
            }}
          >
            No entries yet. Be the first to add something!
          </p>
        </motion.div>
      )}

      {/* Error */}
      {error && (
        <p
          className="text-sm py-4"
          style={{ color: "#e8917a", fontFamily: "var(--font-inter), sans-serif" }}
          role="alert"
        >
          {error}
        </p>
      )}

      {/* Entries */}
      <AnimatePresence initial={false}>
        {entries.map((entry, i) => (
          <motion.div
            key={entry.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: i < 5 ? i * 0.06 : 0 }}
          >
            <ThreadEntryCard entry={entry} />
          </motion.div>
        ))}
      </AnimatePresence>

      <div ref={bottomRef} aria-hidden="true" />
    </div>
  );
}
