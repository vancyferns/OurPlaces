"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { getThumbnailUrl } from "@/lib/directus";
import type { Memory } from "@/lib/directus";
import { useSound } from "@/contexts/sound-context";

// ─── Rotation helper ─────────────────────────────────────────────────────────

/** Deterministic tilt angle from a memory ID (-4° to +4°) */
function getRotation(id: string): number {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash << 5) - hash + id.charCodeAt(i);
    hash |= 0;
  }
  return (Math.abs(hash) % 9) - 4;
}

const CATEGORY_LABEL: Record<string, string> = {
  school:     "🏫 School",
  travel:     "✈️ Travel",
  birthday:   "🎂 Birthday",
  university: "🎓 Uni",
  everyday:   "☀️ Everyday",
};

// ─── Component ────────────────────────────────────────────────────────────────

type MemoryCardProps = {
  memory: Memory;
  /** Override rotation (default: derived from ID) */
  rotation?: number;
  /** Index for staggered animation delay */
  index?: number;
};

export function MemoryCard({ memory, rotation, index = 0 }: MemoryCardProps) {
  const { playCamera } = useSound();
  const tilt = rotation ?? getRotation(memory.id);
  const coverFileId = typeof memory.cover_image === "string"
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

  return (
    <motion.article
      id={`memory-card-${memory.id}`}
      initial={{ opacity: 0, y: 30, scale: 0.94, rotate: 0 }}
      animate={{
        opacity: 1,
        y: 0,
        scale: 1,
        rotate: tilt,
        filter: "saturate(1) brightness(1)",
      }}
      whileHover={{
        scale: 1.06,
        rotate: 0,
        y: -8,
        zIndex: 10,
        transition: { duration: 0.25, ease: "easeOut" },
      }}
      transition={{
        duration: 0.6,
        delay: index * 0.07,
        ease: [0.22, 1, 0.36, 1],
        // "developing" filter effect
        filter: { duration: 0.8, delay: index * 0.07 + 0.2 },
      }}
      style={{
        originX: 0.5,
        originY: 1,
      }}
      aria-label={`Memory: ${memory.title}`}
    >
      <Link href={`/memory/${memory.id}`} className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-[#c8a96e] rounded-sm" onClick={playCamera}>
        <div
          className="polaroid cursor-pointer select-none relative"
          style={{ width: "100%", maxWidth: "220px" }}
        >
          {/* Cover image */}
          <div className="relative w-full aspect-square overflow-hidden rounded-sm mb-3">
            {thumbnailUrl ? (
              <Image
                src={thumbnailUrl}
                alt={memory.title}
                fill
                sizes="(max-width: 640px) 50vw, 220px"
                className="object-cover animate-develop"
                unoptimized
              />
            ) : (
              /* Placeholder with category colour */
              <div
                className="w-full h-full flex items-center justify-center"
                style={{
                  background: memory.memory_color
                    ? `linear-gradient(135deg, rgba(26,20,16,1) 0%, ${memory.memory_color}33 100%)`
                    : "linear-gradient(135deg, #2d2419, #3d3222)",
                }}
              >
                <span className="text-4xl opacity-40" aria-hidden="true">
                  {CATEGORY_LABEL[memory.category]?.split(" ")[0] ?? "📷"}
                </span>
              </div>
            )}
          </div>

          {/* Caption */}
          <div className="px-1">
            <p
              className="truncate leading-snug"
              style={{
                fontFamily: "var(--font-playfair), serif",
                color: "#2d2419",
                fontSize: "0.95rem",
                fontWeight: 600,
              }}
            >
              {memory.title}
            </p>
            {memory.location_name && (
              <p
                className="text-xs mt-0.5 truncate"
                style={{ color: "#7a6650", fontFamily: "var(--font-inter), sans-serif" }}
              >
                📍 {memory.location_name}
              </p>
            )}
            <p
              className="text-xs mt-1"
              style={{ color: "#9c8878", fontFamily: "var(--font-inter), sans-serif" }}
            >
              {formattedDate}
            </p>
          </div>

          {/* Category badge */}
          {memory.category && (
            <div
              className="absolute top-2 right-2 text-xs px-2 py-0.5 rounded-full"
              style={{
                background: "rgba(26,20,16,0.65)",
                color: "#c8a96e",
                fontFamily: "var(--font-inter), sans-serif",
                backdropFilter: "blur(4px)",
              }}
            >
              {CATEGORY_LABEL[memory.category] ?? memory.category}
            </div>
          )}
        </div>
      </Link>
    </motion.article>
  );
}
