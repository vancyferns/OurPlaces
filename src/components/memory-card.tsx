"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { getThumbnailUrl } from "@/lib/directus";
import type { Memory } from "@/lib/directus";
import { useSound } from "@/contexts/sound-context";

/** Deterministic subtle tilt angle from a memory ID (-2° to +2°) */
function getRotation(id: string): number {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash << 5) - hash + id.charCodeAt(i);
    hash |= 0;
  }
  return (Math.abs(hash) % 5) - 2;
}

const CATEGORY_LABEL: Record<string, string> = {
  school:     "School",
  travel:     "Travel",
  birthday:   "Birthday",
  university: "Uni",
  everyday:   "Everyday",
};

const CATEGORY_ICON: Record<string, string> = {
  school:     "🏫",
  travel:     "✈️",
  birthday:   "🎂",
  university: "🎓",
  everyday:   "☀️",
};

type MemoryCardProps = {
  memory: Memory;
  rotation?: number;
  index?: number;
};

export function MemoryCard({ memory, rotation, index = 0 }: MemoryCardProps) {
  const { playCamera } = useSound();
  const tilt = rotation ?? getRotation(memory.id);
  const coverFileId =
    typeof memory.cover_image === "string"
      ? memory.cover_image
      : memory.cover_image?.id ?? null;

  const thumbnailUrl = coverFileId
    ? getThumbnailUrl(coverFileId, { width: 400, height: 400, fit: "cover", format: "webp", quality: 80 })
    : null;

  const formattedDate = memory.date
    ? new Date(memory.date).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "";

  const accessSummary =
    memory.visibility === "private"
      ? "Only me"
      : memory.visibility === "all_friends"
      ? "All friends"
      : memory.visibility === "selected_friends"
      ? `${Array.isArray(memory.shared_with) ? memory.shared_with.length + 1 : 1} in circle`
      : null;

  return (
    <motion.article
      id={`memory-card-${memory.id}`}
      initial={{ opacity: 0, y: 18, scale: 0.96, rotate: 0 }}
      animate={{
        opacity: 1,
        y: 0,
        scale: 1,
        rotate: tilt,
      }}
      whileHover={{
        scale: 1.03,
        rotate: 0,
        y: -4,
        zIndex: 10,
        transition: { duration: 0.2, ease: "easeOut" },
      }}
      whileTap={{ scale: 0.97 }}
      transition={{
        duration: 0.4,
        delay: Math.min(index * 0.04, 0.25),
        ease: [0.22, 1, 0.36, 1],
      }}
      className="w-full"
      aria-label={`Memory: ${memory.title}`}
    >
      <Link
        href={`/memory/${memory.id}`}
        className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-[#c8a96e] rounded-sm"
        onClick={playCamera}
      >
        <div className="polaroid cursor-pointer select-none relative w-full">
          {/* Cover image */}
          <div className="relative w-full aspect-square overflow-hidden rounded-sm mb-2 sm:mb-3">
            {thumbnailUrl ? (
              <Image
                src={thumbnailUrl}
                alt={memory.title}
                fill
                sizes="(max-width: 640px) 46vw, 240px"
                className="object-cover animate-develop"
                unoptimized
              />
            ) : (
              <div
                className="w-full h-full flex items-center justify-center"
                style={{
                  background: memory.memory_color
                    ? `linear-gradient(135deg, rgba(26,20,16,1) 0%, ${memory.memory_color}33 100%)`
                    : "linear-gradient(135deg, #2d2419, #3d3222)",
                }}
              >
                <span className="text-3xl sm:text-4xl opacity-45" aria-hidden="true">
                  {CATEGORY_ICON[memory.category] ?? "📷"}
                </span>
              </div>
            )}

            {/* Subtle measured bottom scrim for category */}
            {memory.category && (
              <div
                className="absolute inset-x-0 bottom-0 px-2 py-1 flex items-center justify-end"
                style={{
                  background: "linear-gradient(to top, rgba(26,20,16,0.72), transparent)",
                }}
              >
                <span
                  className="text-[11px] font-medium"
                  style={{ color: "#f0ebe6", fontFamily: "var(--font-inter), sans-serif" }}
                >
                  {CATEGORY_ICON[memory.category]} {CATEGORY_LABEL[memory.category] ?? memory.category}
                </span>
              </div>
            )}
          </div>

          {/* Clean unboxed polaroid caption */}
          <div className="px-0.5 sm:px-1 space-y-0.5">
            <p
              className="truncate leading-snug text-sm sm:text-[0.95rem] font-semibold"
              style={{
                fontFamily: "var(--font-playfair), serif",
                color: "#2d2419",
              }}
            >
              {memory.title}
            </p>
            {memory.location_name && (
              <p
                className="text-[11px] sm:text-xs truncate"
                style={{ color: "#6d5943", fontFamily: "var(--font-inter), sans-serif" }}
              >
                {memory.location_name}
              </p>
            )}
            <p
              className="text-[11px] truncate"
              style={{ color: "#7a6650", fontFamily: "var(--font-inter), sans-serif" }}
            >
              {[formattedDate, accessSummary].filter(Boolean).join(" · ")}
            </p>
          </div>
        </div>
      </Link>
    </motion.article>
  );
}
