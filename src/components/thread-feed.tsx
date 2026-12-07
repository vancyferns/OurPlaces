"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MessageCircle } from "lucide-react";
import { directus, createRealtimeClient, readItems } from "@/lib/directus";
import type { ThreadEntry } from "@/lib/directus";
import { ThreadEntryCard } from "@/components/thread-entry";

type Props = {
  memoryId: string;
  refreshKey?: number;
};

export function ThreadFeed({ memoryId, refreshKey = 0 }: Props) {
  const [entries, setEntries] = useState<ThreadEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const unsubscribeRef = useRef<(() => void) | undefined>(undefined);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [entries.length]);

  const loadEntries = useCallback(async () => {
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
          "date_created",
        ],
        limit: -1,
      })
    );
    return data as ThreadEntry[];
  }, [memoryId]);

  useEffect(() => {
    if (refreshKey === 0) return;
    let active = true;
    loadEntries()
      .then((data) => {
        if (active) setEntries(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [refreshKey, loadEntries]);

  useEffect(() => {
    let isActive = true;
    loadEntries()
      .then((data) => {
        if (isActive) {
          setEntries(data);
          setError(null);
        }
      })
      .catch(() => {
        if (isActive) setError("Couldn't load thread entries.");
      })
      .finally(() => {
        if (isActive) setIsLoading(false);
      });

    const rtClient = createRealtimeClient();

    async function setupWebSocket() {
      try {
        await rtClient.connect();
        if (!isActive) return;

        const result = await rtClient.subscribe("thread_entries", {
          event: "create",
          query: {
            filter: { memory_id: { _eq: memoryId } } as Record<string, unknown>,
            fields: [
              "id",
              "type",
              "content",
              "photos",
              "voice_note",
              "sticky_color",
              "created_by",
              "date_created",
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
              const ids = new Set(prev.map((e) => e.id));
              const novel = incoming.filter((e) => !ids.has(e.id));
              return novel.length > 0 ? [...prev, ...novel] : prev;
            });
          }
        }
      } catch {
        // Real-time unavailable — standard fetch still works
      }
    }

    void setupWebSocket();

    return () => {
      isActive = false;
      unsubscribeRef.current?.();
    };
  }, [memoryId, loadEntries]);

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
      {entries.length === 0 && !error && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="py-12 text-center"
        >
          <div className="w-12 h-12 mx-auto mb-3 rounded-2xl bg-[#221913] border border-[#F2A93B]/20 flex items-center justify-center text-[#F2A93B]">
            <MessageCircle className="w-5 h-5" aria-hidden="true" />
          </div>
          <p
            className="text-base text-[#857263]"
            style={{ fontFamily: "var(--font-playfair), serif" }}
          >
            No notes yet. Leave the first comment or note!
          </p>
        </motion.div>
      )}

      {error && (
        <p className="text-sm py-4 text-[#E85D3F]" role="alert">
          {error}
        </p>
      )}

      <AnimatePresence initial={false}>
        {entries.map((entry, i) => (
          <motion.div
            key={entry.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: i < 5 ? i * 0.05 : 0 }}
          >
            <ThreadEntryCard entry={entry} />
          </motion.div>
        ))}
      </AnimatePresence>

      <div ref={bottomRef} aria-hidden="true" />
    </div>
  );
}
