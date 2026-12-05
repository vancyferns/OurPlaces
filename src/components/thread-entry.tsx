"use client";

import type { ThreadEntry } from "@/lib/directus";
import { getAssetUrl, getThumbnailUrl } from "@/lib/directus";
import { WaveformPlayer } from "@/components/waveform-player";
import Image from "next/image";

const REACTIONS = ["❤️","😂","😮","😭","🔥","✨","🎉","👏","🥺","😍"];

type Props = {
  entry: ThreadEntry;
};

// ── Small user avatar placeholder ─────────────────────────────────────────────

function Avatar({ name }: { name: string }) {
  return (
    <div
      className="w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center text-xs font-semibold select-none"
      style={{
        background: "rgba(200,169,110,0.15)",
        color: "#c8a96e",
        fontFamily: "var(--font-inter), sans-serif",
        border: "1px solid rgba(200,169,110,0.2)",
      }}
      aria-hidden="true"
    >
      {name.charAt(0).toUpperCase()}
    </div>
  );
}

// ── Photo grid ─────────────────────────────────────────────────────────────────

function PhotoGrid({ photos, stickyColor }: { photos: string[]; stickyColor?: string }) {
  const count = photos.length;
  if (count === 0) return null;

  const gridClass =
    count === 1
      ? "grid-cols-1"
      : count === 2
      ? "grid-cols-2"
      : count >= 3
      ? "grid-cols-2"
      : "grid-cols-2";

  const sticky = stickyColor;
  const preset: Record<string, { border: string }> = {
    sand: { border: "rgba(200,169,110,0.25)" },
    mint: { border: "rgba(115,158,105,0.25)" },
    rose: { border: "rgba(192,77,51,0.25)" },
    sky: { border: "rgba(77,122,192,0.25)" },
    lilac: { border: "rgba(137,107,166,0.25)" },
    graphite: { border: "rgba(160,160,160,0.22)" },
  };
  const isHex = typeof sticky === "string" && /^#([0-9a-fA-F]{3}){1,2}$/.test(sticky);
  const border =
    (sticky && preset[sticky]?.border) || (isHex ? `${sticky}55` : "rgba(200,169,110,0.15)");

  return (
    <div className={`grid gap-1 rounded-xl overflow-hidden ${gridClass}`} style={{ border: `1px solid ${border}` }}>
      {photos.slice(0, 4).map((fileId, i) => {
        const url = getThumbnailUrl(fileId, {
          width: 600, height: 600, fit: "cover", format: "webp", quality: 80,
        });
        const isLast = i === 3 && count > 4;
        return (
          <div
            key={fileId}
            className="relative overflow-hidden"
            style={{
              aspectRatio: count === 1 ? "4/3" : "1",
              gridColumn: count === 3 && i === 2 ? "span 2" : undefined,
            }}
          >
            <Image
              src={url}
              alt={`Photo ${i + 1}`}
              fill
              sizes="300px"
              className="object-cover animate-develop"
              unoptimized
            />
            {isLast && (
              <div
                className="absolute inset-0 flex items-center justify-center text-xl font-bold"
                style={{
                  background: "rgba(26,20,16,0.7)",
                  color: "#f0ebe6",
                  fontFamily: "var(--font-inter), sans-serif",
                }}
              >
                +{count - 4}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ── Future message lock overlay ────────────────────────────────────────────────

function FutureLock({ unlockDate }: { unlockDate: string }) {
  const date = new Date(unlockDate);
  const formatted = date.toLocaleDateString("en-IN", {
    day: "numeric", month: "long", year: "numeric",
  });
  return (
    <div
      className="flex flex-col items-center gap-2 py-6 px-4 rounded-xl text-center"
      style={{
        background: "rgba(45,36,25,0.6)",
        border: "1px solid rgba(200,169,110,0.15)",
      }}
      aria-label="Future message, locked"
    >
      <div className="wax-seal w-12 h-12 rounded-full flex items-center justify-center text-xl">
        🔒
      </div>
      <p
        className="text-sm font-medium"
        style={{ color: "#c0b0a2", fontFamily: "var(--font-playfair), serif" }}
      >
        A message from the past
      </p>
      <p
        className="text-xs"
        style={{ color: "#7a6650", fontFamily: "var(--font-inter), sans-serif" }}
      >
        Unlocks on {formatted}
      </p>
    </div>
  );
}

// ── Main component ─────────────────────────────────────────────────────────────

export function ThreadEntryCard({ entry }: Props) {
  const authorName =
    (typeof entry.created_by === "object" && entry.created_by !== null)
      ? entry.created_by.first_name ?? entry.created_by.email?.split("@")[0] ?? "Friend"
      : "Friend";

  const isLocked =
    entry.is_future_message &&
    entry.unlock_date &&
    new Date(entry.unlock_date) > new Date();

  const timeStr = entry.date_created
    ? new Date(entry.date_created).toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

  // Reaction entries get special compact treatment
  if (entry.type === "reaction") {
    return (
      <div
        id={`entry-${entry.id}`}
        className="flex items-center gap-3 py-2"
        role="article"
        aria-label={`Reaction from ${authorName}`}
      >
        <Avatar name={authorName} />
        <span className="text-3xl" aria-label={entry.content ?? "reaction"}>
          {entry.content}
        </span>
        <span
          className="text-xs"
          style={{ color: "#5c4d37", fontFamily: "var(--font-inter), sans-serif" }}
        >
          {authorName} · {timeStr}
        </span>
      </div>
    );
  }

  return (
    <article
      id={`entry-${entry.id}`}
      className="flex gap-3 py-3"
      aria-label={`${entry.type} entry from ${authorName}`}
    >
      <Avatar name={authorName} />

      <div className="flex-1 min-w-0">
        {/* Author + time */}
        <div className="flex items-baseline gap-2 mb-2">
          <span
            className="text-sm font-medium"
            style={{
              color: "#c0b0a2",
              fontFamily: "var(--font-inter), sans-serif",
            }}
          >
            {authorName}
          </span>
          <span
            className="text-xs"
            style={{ color: "#5c4d37", fontFamily: "var(--font-inter), sans-serif" }}
          >
            {timeStr}
          </span>
          {entry.is_future_message && (
            <span
              className="text-xs px-2 py-0.5 rounded-full"
              style={{
                background: "rgba(200,169,110,0.1)",
                color: "#c8a96e",
                fontFamily: "var(--font-inter), sans-serif",
              }}
            >
              ✉️ future
            </span>
          )}
        </div>

        {/* Content */}
        {isLocked ? (
          <FutureLock unlockDate={entry.unlock_date!} />
        ) : (
          <>
            {/* Text */}
            {entry.type === "text" && entry.content && (
              (() => {
                const sticky = entry.sticky_color ?? undefined;
                const preset: Record<string, { bg: string; border: string; text: string }> = {
                  sand: { bg: "rgba(200,169,110,0.18)", border: "rgba(200,169,110,0.25)", text: "#f0ebe6" },
                  mint: { bg: "rgba(115,158,105,0.18)", border: "rgba(115,158,105,0.25)", text: "#f0ebe6" },
                  rose: { bg: "rgba(192,77,51,0.18)", border: "rgba(192,77,51,0.25)", text: "#f0ebe6" },
                  sky: { bg: "rgba(77,122,192,0.18)", border: "rgba(77,122,192,0.25)", text: "#f0ebe6" },
                  lilac: { bg: "rgba(137,107,166,0.18)", border: "rgba(137,107,166,0.25)", text: "#f0ebe6" },
                  graphite: { bg: "rgba(160,160,160,0.14)", border: "rgba(160,160,160,0.22)", text: "#f0ebe6" },
                };

                const isHex = typeof sticky === "string" && /^#([0-9a-fA-F]{3}){1,2}$/.test(sticky);
                const theme =
                  (sticky && preset[sticky]) ||
                  (isHex
                    ? {
                        bg: `${sticky}26`,
                        border: `${sticky}55`,
                        text: "#f0ebe6",
                      }
                    : null);

                return (
                  <div
                    className="px-4 py-3 rounded-2xl rounded-tl-sm text-sm leading-relaxed whitespace-pre-wrap"
                    style={{
                      background: theme?.bg ?? "rgba(45,36,25,0.7)",
                      border: `1px solid ${theme?.border ?? "rgba(200,169,110,0.1)"}`,
                      color: theme?.text ?? "#ddd3cb",
                      fontFamily: "var(--font-playfair), serif",
                      fontSize: "0.975rem",
                      lineHeight: 1.75,
                    }}
                  >
                    {entry.content}
                  </div>
                );
              })()
            )}

            {/* Voice note */}
            {entry.type === "voice" && entry.voice_note && (
              <WaveformPlayer
                src={getAssetUrl(
                  typeof entry.voice_note === "string"
                    ? entry.voice_note
                    : entry.voice_note.id
                )}
                label={`Voice note from ${authorName}`}
              />
            )}

            {/* Video */}
            {entry.type === "video" && entry.photos && entry.photos.length > 0 && (
              <div style={{ maxWidth: 360 }}>
                <div className="relative aspect-video rounded-xl overflow-hidden bg-black mb-2">
                  <video
                    src={getAssetUrl(typeof entry.photos[0] === "string" ? entry.photos[0] : entry.photos[0].id)}
                    controls
                    className="w-full h-full"
                  />
                </div>
                {entry.content && (
                  <p
                    className="text-sm leading-relaxed"
                    style={{
                      color: "#9c8878",
                      fontFamily: "var(--font-playfair), serif",
                    }}
                  >
                    {entry.content}
                  </p>
                )}
              </div>
            )}

            {/* Photos */}
            {entry.type === "photo" && entry.photos && entry.photos.length > 0 && (
              <div style={{ maxWidth: 360 }}>
                <PhotoGrid
                  photos={entry.photos.map((p) => (typeof p === "string" ? p : p.id))}
                  stickyColor={entry.sticky_color ?? undefined}
                />
                {entry.content && (
                  <p
                    className="mt-2 text-sm"
                    style={{
                      color: "#9c8878",
                      fontFamily: "var(--font-playfair), serif",
                    }}
                  >
                    {entry.content}
                  </p>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </article>
  );
}
