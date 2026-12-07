"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import { Heart, Lock, Images, MessageCircle } from "lucide-react";
import { getThumbnailUrl, toggleGalleryLike, type Memory } from "@/lib/directus";
import { useSound } from "@/contexts/sound-context";
import { CategoryIcon } from "@/components/keepsly-logo";

const CATEGORY_LABEL: Record<string, string> = {
  school: "School",
  travel: "Travel",
  birthday: "Birthday",
  university: "Uni",
  everyday: "Everyday",
};

const COLOR_MAP: Record<string, string> = {
  sand: "#F2A93B",
  mint: "#6E9F66",
  rose: "#E85D3F",
  sky: "#2D9596",
  lilac: "#9A7BB8",
  graphite: "#857263",
};

const ASPECT_CLASSES = ["aspect-[4/5]", "aspect-[4/3]", "aspect-square", "aspect-[3/4]"];

type MemoryCardProps = {
  memory: Memory;
  index?: number;
};

export function MemoryCard({ memory, index = 0 }: MemoryCardProps) {
  const { playCamera, playClick } = useSound();
  const [liked, setLiked] = useState(Boolean(memory.liked_by_me));
  const [likeCount, setLikeCount] = useState(memory.like_count ?? 0);
  const [liking, setLiking] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const coverFileId =
    typeof memory.cover_image === "string"
      ? memory.cover_image
      : memory.cover_image?.id ?? memory.preview_assets?.[0] ?? null;

  const thumbnailUrl = coverFileId
    ? getThumbnailUrl(coverFileId, {
        width: 720,
        fit: "cover",
        format: "webp",
        quality: 84,
      })
    : null;

  const aspectClass = ASPECT_CLASSES[index % ASPECT_CLASSES.length];

  const accentHex =
    memory.memory_color && COLOR_MAP[memory.memory_color]
      ? COLOR_MAP[memory.memory_color]
      : memory.memory_color && /^#([0-9a-fA-F]{3}){1,2}$/.test(memory.memory_color)
      ? memory.memory_color
      : "#F2A93B";

  const formattedDate = memory.date
    ? new Date(memory.date).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "";

  const creatorName =
    typeof memory.created_by === "object" && memory.created_by !== null
      ? memory.created_by.first_name || memory.created_by.email.split("@")[0]
      : "Circle";

  const collabCount = (memory.collaborators?.length ?? 0) + 1;
  const viewerCount = memory.viewers?.length ?? 0;
  const frameCount = memory.frame_count ?? (coverFileId ? 1 : 0);
  const commentCount = memory.comment_count ?? 0;

  const roleLabel =
    memory.my_role === "owner"
      ? "Owner"
      : memory.my_role === "collaborator"
      ? "Collaborator"
      : memory.my_role === "viewer"
      ? "Viewer"
      : null;

  async function handleLike(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (liking) return;
    playClick();
    const nextLiked = !liked;
    setLiked(nextLiked);
    setLikeCount((c) => Math.max(0, c + (nextLiked ? 1 : -1)));
    setLiking(true);
    try {
      const res = await toggleGalleryLike(memory.id);
      setLiked(res.liked);
      setLikeCount(res.like_count);
    } catch {
      setLiked(!nextLiked);
      setLikeCount((c) => Math.max(0, c + (nextLiked ? -1 : 1)));
    } finally {
      setLiking(false);
    }
  }

  const metaParts = [
    memory.location_name,
    formattedDate,
    memory.visibility === "private"
      ? "Only me"
      : memory.visibility === "all_friends"
      ? "All friends"
      : `${collabCount} collab${viewerCount > 0 ? ` · ${viewerCount} viewer${viewerCount === 1 ? "" : "s"}` : ""}`,
  ].filter(Boolean);

  return (
    <motion.article
      id={`memory-card-${memory.id}`}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: Math.min(index * 0.04, 0.24) }}
      className="group w-full rounded-2xl overflow-hidden bg-[#221913] border border-[#F2A93B]/15 hover:border-[#F2A93B]/40 transition-all duration-200 shadow-lg active:scale-[0.99]"
      aria-label={`Gallery: ${memory.title}`}
    >
      <Link
        href={`/memory/${memory.id}`}
        onClick={playCamera}
        className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F2A93B]"
      >
        <div className="h-1 w-full" style={{ background: accentHex }} />

        <div className={`relative w-full ${aspectClass} overflow-hidden bg-[#1A130F]`}>
          {thumbnailUrl && !imgFailed ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={thumbnailUrl}
              alt={memory.title}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
            />
          ) : (
            <div
              className="w-full h-full flex items-center justify-center text-[#F2A93B]/55"
              style={{
                background: `linear-gradient(145deg, #1A130F 0%, ${accentHex}2A 100%)`,
              }}
            >
              <CategoryIcon category={memory.category} className="w-10 h-10" />
            </div>
          )}

          {/* Measured darkroom scrim */}
          <div
            className="absolute inset-x-0 bottom-0 px-3.5 pt-10 pb-3 flex items-end justify-between gap-2"
            style={{
              background:
                "linear-gradient(to top, rgba(11,8,6,0.9) 0%, rgba(11,8,6,0.45) 55%, transparent 100%)",
            }}
          >
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono tabular-nums text-[#F7F1E8]/90">
              <Images className="w-3.5 h-3.5 text-[#F2A93B]" strokeWidth={2} aria-hidden="true" />
              <span>
                {frameCount} {frameCount === 1 ? "frame" : "frames"}
                {roleLabel ? ` · ${roleLabel}` : ""}
              </span>
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#F2A93B]">
              <CategoryIcon category={memory.category} className="w-3.5 h-3.5" />
              <span>{CATEGORY_LABEL[memory.category] ?? memory.category}</span>
            </span>
          </div>
        </div>

        <div className="p-3.5 sm:p-4 space-y-2">
          <div className="flex items-start justify-between gap-2.5">
            <div className="min-w-0 flex-1">
              <h2
                className="text-base sm:text-lg font-bold text-[#F7F1E8] truncate leading-snug"
                style={{ fontFamily: "var(--font-playfair), serif" }}
              >
                {memory.title}
              </h2>
              <p className="text-xs text-[#B3A293] mt-0.5 truncate">
                By {creatorName}
              </p>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {commentCount > 0 && (
                <span className="inline-flex items-center gap-1 text-xs font-mono tabular-nums text-[#B3A293] px-2 min-h-[40px]">
                  <MessageCircle className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />
                  <span>{commentCount}</span>
                </span>
              )}

              <button
                type="button"
                onClick={handleLike}
                aria-label={liked ? `Unlike ${memory.title}` : `Like ${memory.title}`}
                aria-pressed={liked}
                className="inline-flex items-center justify-center gap-1.5 px-3 min-h-[44px] min-w-[44px] rounded-xl text-xs font-mono tabular-nums transition-colors active:scale-95"
                style={{
                  background: liked ? "rgba(232,93,63,0.18)" : "rgba(44,33,25,0.85)",
                  color: liked ? "#E85D3F" : "#B3A293",
                  border: liked
                    ? "1px solid rgba(232,93,63,0.42)"
                    : "1px solid rgba(242,169,59,0.14)",
                }}
              >
                <Heart
                  className="w-4 h-4"
                  strokeWidth={2}
                  fill={liked ? "#E85D3F" : "none"}
                  aria-hidden="true"
                />
                <span>{likeCount}</span>
              </button>
            </div>
          </div>

          {memory.description && (
            <p className="text-xs sm:text-sm text-[#B3A293]/90 line-clamp-2 leading-relaxed">
              {memory.description}
            </p>
          )}

          <div className="flex items-center gap-1.5 flex-wrap text-[11px] text-[#857263] leading-relaxed">
            <span>{metaParts.join(" · ")}</span>
            {memory.allow_downloads === false && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-[#B3A293]">
                  <Lock className="w-3 h-3" strokeWidth={2} aria-hidden="true" />
                  <span>Downloads locked</span>
                </span>
              </>
            )}
          </div>
        </div>
      </Link>
    </motion.article>
  );
}
