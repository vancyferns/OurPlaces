"use client";

import type { ThreadEntry } from "@/lib/directus";
import { getAssetUrl, getThumbnailUrl } from "@/lib/directus";
import { WaveformPlayer } from "@/components/waveform-player";

type Props = {
  entry: ThreadEntry;
};

function Avatar({ name }: { name: string }) {
  return (
    <div
      className="w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center text-xs font-semibold select-none bg-[#F2A93B]/15 text-[#F2A93B] border border-[#F2A93B]/25"
      aria-hidden="true"
    >
      {name.charAt(0).toUpperCase()}
    </div>
  );
}

function PhotoGrid({ photos, stickyColor }: { photos: string[]; stickyColor?: string }) {
  const count = photos.length;
  if (count === 0) return null;

  const gridClass = count === 1 ? "grid-cols-1" : "grid-cols-2";

  const sticky = stickyColor;
  const preset: Record<string, { border: string }> = {
    sand: { border: "rgba(242,169,59,0.28)" },
    mint: { border: "rgba(110,159,102,0.28)" },
    rose: { border: "rgba(232,93,63,0.28)" },
    sky: { border: "rgba(45,149,150,0.28)" },
    lilac: { border: "rgba(154,123,184,0.28)" },
    graphite: { border: "rgba(133,114,99,0.25)" },
  };
  const isHex = typeof sticky === "string" && /^#([0-9a-fA-F]{3}){1,2}$/.test(sticky);
  const border =
    (sticky && preset[sticky]?.border) || (isHex ? `${sticky}55` : "rgba(242,169,59,0.18)");

  return (
    <div
      className={`grid gap-1 rounded-xl overflow-hidden ${gridClass}`}
      style={{ border: `1px solid ${border}` }}
    >
      {photos.slice(0, 4).map((fileId, i) => {
        const url = getThumbnailUrl(fileId, {
          width: 600,
          height: 600,
          fit: "cover",
          format: "webp",
          quality: 82,
        });
        const isLast = i === 3 && count > 4;
        return (
          <div
            key={fileId}
            className="relative overflow-hidden bg-[#1A130F]"
            style={{
              aspectRatio: count === 1 ? "4/3" : "1",
              gridColumn: count === 3 && i === 2 ? "span 2" : undefined,
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={url}
              alt={`Photo ${i + 1}`}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            {isLast && (
              <div className="absolute inset-0 flex items-center justify-center text-xl font-bold bg-[#130E0B]/75 text-[#F7F1E8]">
                +{count - 4}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function ThreadEntryCard({ entry }: Props) {
  const authorName =
    typeof entry.created_by === "object" && entry.created_by !== null
      ? entry.created_by.first_name ?? entry.created_by.email?.split("@")[0] ?? "Friend"
      : "Friend";

  const timeStr = entry.date_created
    ? new Date(entry.date_created).toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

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
        <span className="text-xs text-[#857263]">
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
        <div className="flex items-baseline gap-2 mb-1.5">
          <span className="text-sm font-medium text-[#F7F1E8]">{authorName}</span>
          <span className="text-xs text-[#857263] font-mono">{timeStr}</span>
        </div>

        <>
            {entry.type === "text" && entry.content && (() => {
              const sticky = entry.sticky_color ?? undefined;
              const preset: Record<string, { bg: string; border: string; text: string }> = {
                sand: { bg: "rgba(242,169,59,0.16)", border: "rgba(242,169,59,0.28)", text: "#F7F1E8" },
                mint: { bg: "rgba(110,159,102,0.16)", border: "rgba(110,159,102,0.28)", text: "#F7F1E8" },
                rose: { bg: "rgba(232,93,63,0.16)", border: "rgba(232,93,63,0.28)", text: "#F7F1E8" },
                sky: { bg: "rgba(45,149,150,0.16)", border: "rgba(45,149,150,0.28)", text: "#F7F1E8" },
                lilac: { bg: "rgba(154,123,184,0.16)", border: "rgba(154,123,184,0.28)", text: "#F7F1E8" },
                graphite: { bg: "rgba(133,114,99,0.16)", border: "rgba(133,114,99,0.25)", text: "#F7F1E8" },
              };

              const isHex = typeof sticky === "string" && /^#([0-9a-fA-F]{3}){1,2}$/.test(sticky);
              const theme =
                (sticky && preset[sticky]) ||
                (isHex ? { bg: `${sticky}26`, border: `${sticky}55`, text: "#F7F1E8" } : null);

              return (
                <div
                  className="px-4 py-3 rounded-2xl rounded-tl-sm text-sm leading-relaxed whitespace-pre-wrap"
                  style={{
                    background: theme?.bg ?? "rgba(34,25,19,0.85)",
                    border: `1px solid ${theme?.border ?? "rgba(242,169,59,0.14)"}`,
                    color: theme?.text ?? "#F7F1E8",
                    fontFamily: "var(--font-playfair), serif",
                    fontSize: "0.975rem",
                    lineHeight: 1.75,
                  }}
                >
                  {entry.content}
                </div>
              );
            })()}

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

            {entry.type === "video" && entry.photos && entry.photos.length > 0 && (
              <div style={{ maxWidth: 360 }}>
                <div className="relative aspect-video rounded-xl overflow-hidden bg-black mb-2">
                  <video
                    src={getAssetUrl(
                      typeof entry.photos[0] === "string" ? entry.photos[0] : entry.photos[0].id
                    )}
                    controls
                    className="w-full h-full"
                  />
                </div>
                {entry.content && (
                  <p
                    className="text-sm leading-relaxed text-[#B3A293]"
                    style={{ fontFamily: "var(--font-playfair), serif" }}
                  >
                    {entry.content}
                  </p>
                )}
              </div>
            )}

            {entry.type === "photo" && entry.photos && entry.photos.length > 0 && (
              <div style={{ maxWidth: 360 }}>
                <PhotoGrid
                  photos={entry.photos.map((p) => (typeof p === "string" ? p : p.id))}
                  stickyColor={entry.sticky_color ?? undefined}
                />
                {entry.content && (
                  <p
                    className="mt-2 text-sm text-[#B3A293]"
                    style={{ fontFamily: "var(--font-playfair), serif" }}
                  >
                    {entry.content}
                  </p>
                )}
              </div>
            )}
        </>
      </div>
    </article>
  );
}
