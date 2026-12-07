"use client";

import { useEffect, useState, useRef, type FormEvent } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Heart,
  Lock,
  MessageCircle,
  Send,
  Share2,
  X,
} from "lucide-react";
import {
  getAssetUrl,
  toggleFrameLike,
  reshareGallery,
  type GalleryFrame,
  type ThreadEntry,
} from "@/lib/directus";
import { useSound } from "@/contexts/sound-context";

type LightboxModalProps = {
  memoryId: string;
  memoryTitle: string;
  allowReshare: boolean;
  frames: GalleryFrame[];
  initialIndex: number;
  onClose: () => void;
  onFrameLiked?: (assetId: string, liked: boolean, likeCount: number) => void;
};

export function LightboxModal({
  memoryId,
  memoryTitle,
  allowReshare,
  frames,
  initialIndex,
  onClose,
  onFrameLiked,
}: LightboxModalProps) {
  const { playClick } = useSound();
  const [index, setIndex] = useState(initialIndex);
  const [comments, setComments] = useState<ThreadEntry[]>([]);
  const [loadingComments, setLoadingComments] = useState(true);
  const [commentText, setCommentText] = useState("");
  const [postingComment, setPostingComment] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [likedMap, setLikedMap] = useState<Record<string, { liked: boolean; count: number }>>({});
  const [mobileCommentsOpen, setMobileCommentsOpen] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const safeIndex = Math.max(0, Math.min(index, frames.length - 1));
  const frame = frames[safeIndex];

  // Keyboard navigation + Escape close
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowRight") {
        setIndex((i) => (i + 1) % frames.length);
      } else if (e.key === "ArrowLeft") {
        setIndex((i) => (i - 1 + frames.length) % frames.length);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [frames.length, onClose]);

  // Load comments tied to this specific frame
  useEffect(() => {
    if (!frame) return;
    let active = true;
    Promise.resolve().then(() => {
      if (active) setLoadingComments(true);
    });
    fetch(`/api/memories/${encodeURIComponent(memoryId)}/thread?assetId=${encodeURIComponent(frame.id)}`, {
      credentials: "include",
    })
      .then((res) => (res.ok ? res.json() : { data: [] }))
      .then((json: { data?: ThreadEntry[] }) => {
        if (active) setComments(Array.isArray(json.data) ? json.data : []);
      })
      .catch(() => {
        if (active) setComments([]);
      })
      .finally(() => {
        if (active) setLoadingComments(false);
      });
    return () => {
      active = false;
    };
  }, [memoryId, frame]);

  if (!frame) return null;

  const currentLike = likedMap[frame.id] ?? {
    liked: frame.liked_by_me,
    count: frame.like_count,
  };

  const uploaderName =
    frame.owner_user?.first_name ||
    frame.owner_user?.email?.split("@")[0] ||
    "Friend";

  const cloudAttribution =
    frame.provider === "cloudinary"
      ? `${uploaderName}'s Cloudinary${frame.cloud_name ? ` (${frame.cloud_name})` : ""}`
      : "Demo Film Roll";

  const mediaUrl = getAssetUrl(frame.id);
  const downloadUrl = `${mediaUrl}?download=1`;

  async function handleLikeFrame() {
    playClick();
    const nextLiked = !currentLike.liked;
    const optimisticCount = Math.max(0, currentLike.count + (nextLiked ? 1 : -1));
    setLikedMap((prev) => ({
      ...prev,
      [frame.id]: { liked: nextLiked, count: optimisticCount },
    }));
    try {
      const res = await toggleFrameLike(memoryId, frame.id);
      setLikedMap((prev) => ({
        ...prev,
        [frame.id]: { liked: res.liked, count: res.like_count },
      }));
      onFrameLiked?.(frame.id, res.liked, res.like_count);
    } catch {
      setLikedMap((prev) => ({
        ...prev,
        [frame.id]: currentLike,
      }));
    }
  }

  async function handleReshare() {
    playClick();
    if (!allowReshare) {
      setStatusNote("Resharing is locked by the gallery owner.");
      return;
    }
    try {
      const res = await reshareGallery(memoryId);
      const shareUrl = `${window.location.origin}${res.sharePath}`;
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        setStatusNote("Gallery link copied for your circle.");
      } else {
        setStatusNote(`Share path: ${res.sharePath}`);
      }
    } catch (err: unknown) {
      setStatusNote((err as Error)?.message || "Resharing is locked by the gallery owner.");
    }
  }

  async function handlePostComment(e: FormEvent) {
    e.preventDefault();
    if (!commentText.trim() || postingComment) return;
    setPostingComment(true);
    setStatusNote(null);
    try {
      const res = await fetch(`/api/memories/${encodeURIComponent(memoryId)}/thread`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "XMLHttpRequest",
        },
        credentials: "include",
        body: JSON.stringify({
          type: "text",
          content: commentText.trim(),
          asset_id: frame.id,
        }),
      });
      const json = (await res.json()) as { data?: ThreadEntry; error?: string };
      if (!res.ok || !json.data) {
        setStatusNote(json.error || "Could not post comment.");
      } else {
        setComments((prev) => [...prev, json.data!]);
        setCommentText("");
      }
    } catch {
      setStatusNote("Could not post comment.");
    } finally {
      setPostingComment(false);
    }
  }

  return (
    <AnimatePresence>
      <motion.div
        id="lightbox-modal"
        role="dialog"
        aria-modal="true"
        aria-label={`${memoryTitle} photo viewer`}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex flex-col lg:flex-row bg-[#0B0806]/96 backdrop-blur-xl"
      >
        {/* Top bar (Mobile) */}
        <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-[#F2A93B]/15 lg:hidden">
          <div className="min-w-0">
            <span className="font-mono tabular-nums text-xs text-[#F2A93B]">
              {String(safeIndex + 1).padStart(2, "0")} / {String(frames.length).padStart(2, "0")}
            </span>
            <p className="text-[11px] text-[#B3A293] truncate">{cloudAttribution}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close viewer"
            className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-[#F7F1E8] bg-[#221913] border border-[#F2A93B]/20"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Stage */}
        <div
          className="relative flex-1 flex items-center justify-center p-2.5 sm:p-6 min-h-0 select-none"
          onTouchStart={(e) => {
            touchStartX.current = e.touches[0]?.clientX ?? null;
          }}
          onTouchEnd={(e) => {
            if (touchStartX.current === null || frames.length < 2) return;
            const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
            const diff = endX - touchStartX.current;
            if (Math.abs(diff) > 48) {
              setIndex((i) =>
                diff < 0 ? (i + 1) % frames.length : (i - 1 + frames.length) % frames.length
              );
            }
            touchStartX.current = null;
          }}
        >
          {/* Desktop close & counter */}
          <div className="hidden lg:flex items-center justify-between absolute top-4 left-5 right-5 z-10 pointer-events-none">
            <span className="font-mono tabular-nums text-xs text-[#F2A93B] px-3 py-1.5 rounded-lg bg-[#130E0B]/80 border border-[#F2A93B]/20">
              {String(safeIndex + 1).padStart(2, "0")} / {String(frames.length).padStart(2, "0")}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close viewer"
              className="pointer-events-auto min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-[#F7F1E8] bg-[#221913]/90 border border-[#F2A93B]/25 hover:border-[#F2A93B]"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          {frames.length > 1 && (
            <button
              type="button"
              onClick={() => setIndex((i) => (i - 1 + frames.length) % frames.length)}
              aria-label="Previous frame"
              className="flex absolute left-2 sm:left-4 z-10 min-w-[44px] min-h-[44px] rounded-full items-center justify-center bg-[#221913]/85 border border-[#F2A93B]/25 text-[#F7F1E8] hover:border-[#F2A93B]"
            >
              <ChevronLeft className="w-5 h-5" aria-hidden="true" />
            </button>
          )}

          {frame.resource_type === "video" || frame.mime_type.startsWith("video/") ? (
            <video
              key={frame.id}
              src={mediaUrl}
              controls
              controlsList={frame.can_download ? undefined : "nodownload"}
              onContextMenu={(e) => {
                if (!frame.can_download) e.preventDefault();
              }}
              className="max-h-[70dvh] lg:max-h-[86dvh] max-w-full rounded-xl bg-black shadow-2xl"
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={frame.id}
              src={mediaUrl}
              alt={frame.caption || frame.filename_download}
              referrerPolicy="no-referrer"
              draggable={frame.can_download}
              onContextMenu={(e) => {
                if (!frame.can_download) e.preventDefault();
              }}
              className="max-h-[70dvh] lg:max-h-[86dvh] max-w-full object-contain rounded-xl shadow-2xl"
            />
          )}

          {frames.length > 1 && (
            <button
              type="button"
              onClick={() => setIndex((i) => (i + 1) % frames.length)}
              aria-label="Next frame"
              className="flex absolute right-2 sm:right-4 z-10 min-w-[44px] min-h-[44px] rounded-full items-center justify-center bg-[#221913]/85 border border-[#F2A93B]/25 text-[#F7F1E8] hover:border-[#F2A93B]"
            >
              <ChevronRight className="w-5 h-5" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Mobile Compact Action Bar (bottom thumb zone) */}
        <div className="lg:hidden bg-[#18120E] border-t border-[#F2A93B]/15 px-3.5 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] space-y-2">
          {frame.caption && (
            <p
              className="text-sm text-[#F7F1E8] leading-snug line-clamp-2"
              style={{ fontFamily: "var(--font-playfair), serif" }}
            >
              {frame.caption}
            </p>
          )}

          {statusNote && (
            <p className="text-xs text-[#F2A93B]" role="status">
              {statusNote}
            </p>
          )}

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleLikeFrame}
                aria-pressed={currentLike.liked}
                className="inline-flex items-center gap-1.5 px-3 min-h-[44px] rounded-xl text-xs font-mono tabular-nums transition-colors active:scale-95"
                style={{
                  background: currentLike.liked ? "rgba(232,93,63,0.2)" : "#221913",
                  color: currentLike.liked ? "#E85D3F" : "#F7F1E8",
                  border: currentLike.liked
                    ? "1px solid rgba(232,93,63,0.45)"
                    : "1px solid rgba(242,169,59,0.18)",
                }}
              >
                <Heart
                  className={`w-4 h-4 ${currentLike.liked ? "fill-[#E85D3F]" : ""}`}
                  aria-hidden="true"
                />
                <span>{currentLike.count}</span>
              </button>

              {frame.can_download ? (
                <a
                  href={downloadUrl}
                  download={frame.filename_download}
                  aria-label="Download frame"
                  className="inline-flex items-center gap-1.5 px-3 min-h-[44px] rounded-xl text-xs font-medium bg-[#221913] border border-[#6E9F66]/40 text-[#B4D8AE]"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>Save</span>
                </a>
              ) : (
                <span
                  className="inline-flex items-center gap-1.5 px-3 min-h-[44px] rounded-xl text-xs text-[#857263] bg-[#221913]/60 border border-[#F2A93B]/10"
                  title="Downloads disabled by gallery owner"
                >
                  <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Locked</span>
                </span>
              )}

              <button
                type="button"
                onClick={handleReshare}
                aria-label={allowReshare ? "Reshare gallery" : "Resharing locked"}
                className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-xl text-xs transition-colors active:scale-95"
                style={{
                  background: allowReshare ? "rgba(45,149,150,0.16)" : "#221913",
                  border: allowReshare
                    ? "1px solid rgba(45,149,150,0.4)"
                    : "1px solid rgba(242,169,59,0.1)",
                  color: allowReshare ? "#85D3D4" : "#857263",
                }}
              >
                {allowReshare ? (
                  <Share2 className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                )}
              </button>
            </div>

            <button
              type="button"
              onClick={() => setMobileCommentsOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 min-h-[44px] rounded-xl text-xs font-semibold bg-[#221913] border border-[#F2A93B]/30 text-[#F2A93B] active:scale-95"
            >
              <MessageCircle className="w-4 h-4" aria-hidden="true" />
              <span>Comments ({comments.length})</span>
            </button>
          </div>
        </div>

        {/* Mobile Comments Bottom Sheet */}
        {mobileCommentsOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex items-end bg-black/60 backdrop-blur-sm">
            <div className="w-full max-h-[75dvh] flex flex-col rounded-t-3xl bg-[#18120E] border-t border-[#F2A93B]/25">
              <div className="pt-2.5 pb-3 px-4 border-b border-[#F2A93B]/15">
                <div className="w-10 h-1 rounded-full bg-[#F2A93B]/35 mx-auto mb-2.5" />
                <div className="flex items-center justify-between">
                  <p className="text-xs font-mono uppercase tracking-wider text-[#F2A93B]">
                    Frame Comments ({comments.length})
                  </p>
                  <button
                    type="button"
                    onClick={() => setMobileCommentsOpen(false)}
                    aria-label="Close comments"
                    className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-[#B3A293] bg-[#221913]"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
                {loadingComments ? (
                  <div className="space-y-2">
                    <div className="skeleton h-10 rounded-xl" />
                    <div className="skeleton h-10 rounded-xl" />
                  </div>
                ) : comments.length === 0 ? (
                  <p className="text-xs text-[#857263] py-6 text-center">
                    No comments on this frame yet. Leave a note for the circle.
                  </p>
                ) : (
                  comments.map((c) => {
                    const author =
                      typeof c.created_by === "object" && c.created_by !== null
                        ? c.created_by.first_name || c.created_by.email.split("@")[0]
                        : "Friend";
                    return (
                      <div
                        key={c.id}
                        className="rounded-xl px-3.5 py-2.5 bg-[#221913] border border-[#F2A93B]/12"
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="text-xs font-semibold text-[#F2A93B]">{author}</span>
                          <span className="text-[11px] text-[#857263] font-mono">
                            {new Date(c.date_created).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                            })}
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm text-[#F7F1E8] leading-relaxed">
                          {c.content}
                        </p>
                      </div>
                    );
                  })
                )}
              </div>

              <form
                onSubmit={handlePostComment}
                className="p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-[#F2A93B]/15 flex items-center gap-2 bg-[#130E0B]"
              >
                <input
                  type="text"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Comment on this frame…"
                  aria-label="Comment on this frame"
                  className="flex-1 rounded-xl px-3.5 min-h-[44px] text-base bg-[#221913] border border-[#F2A93B]/20 text-[#F7F1E8] placeholder:text-[#857263] outline-none focus:border-[#F2A93B]"
                />
                <button
                  type="submit"
                  disabled={postingComment || !commentText.trim()}
                  aria-label="Post comment"
                  className="inline-flex items-center justify-center gap-1.5 px-4 min-h-[44px] rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-opacity disabled:opacity-45"
                  style={{
                    background: "linear-gradient(135deg, #F2A93B, #E85D3F)",
                    color: "#130E0B",
                  }}
                >
                  <Send className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{postingComment ? "…" : "Post"}</span>
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Desktop Right Inspector & Comments Panel */}
        <aside className="hidden lg:flex w-[390px] xl:w-[410px] flex-col max-h-dvh bg-[#18120E] border-l border-[#F2A93B]/15">
          {/* Attribution + Privacy Guarded Actions */}
          <div className="p-4 border-b border-[#F2A93B]/12 space-y-3">
            <div>
              <p className="text-xs font-mono text-[#F2A93B] truncate">
                Uploaded by {uploaderName} · {cloudAttribution}
              </p>
              {frame.caption && (
                <p
                  className="text-sm text-[#F7F1E8] mt-1.5 leading-relaxed"
                  style={{ fontFamily: "var(--font-playfair), serif" }}
                >
                  {frame.caption}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleLikeFrame}
                aria-pressed={currentLike.liked}
                className="inline-flex items-center gap-1.5 px-3.5 min-h-[42px] rounded-xl text-xs font-mono tabular-nums transition-colors active:scale-95"
                style={{
                  background: currentLike.liked
                    ? "rgba(232,93,63,0.2)"
                    : "rgba(34,25,19,0.9)",
                  color: currentLike.liked ? "#E85D3F" : "#F7F1E8",
                  border: currentLike.liked
                    ? "1px solid rgba(232,93,63,0.45)"
                    : "1px solid rgba(242,169,59,0.18)",
                }}
              >
                <Heart
                  className={`w-4 h-4 ${currentLike.liked ? "fill-[#E85D3F]" : ""}`}
                  aria-hidden="true"
                />
                <span>{currentLike.count}</span>
              </button>

              {frame.can_download ? (
                <a
                  href={downloadUrl}
                  download={frame.filename_download}
                  className="inline-flex items-center gap-1.5 px-3.5 min-h-[42px] rounded-xl text-xs font-medium bg-[#221913] border border-[#6E9F66]/40 text-[#B4D8AE] hover:border-[#6E9F66] transition-colors"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Download</span>
                </a>
              ) : (
                <span
                  className="inline-flex items-center gap-1.5 px-3 min-h-[42px] rounded-xl text-xs text-[#857263] bg-[#221913]/60 border border-[#F2A93B]/10"
                  title="Downloads disabled by gallery owner"
                >
                  <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Downloads disabled</span>
                </span>
              )}

              <button
                type="button"
                onClick={handleReshare}
                className="inline-flex items-center gap-1.5 px-3.5 min-h-[42px] rounded-xl text-xs font-medium transition-colors active:scale-95"
                style={{
                  background: allowReshare ? "rgba(45,149,150,0.16)" : "rgba(34,25,19,0.6)",
                  border: allowReshare
                    ? "1px solid rgba(45,149,150,0.4)"
                    : "1px solid rgba(242,169,59,0.1)",
                  color: allowReshare ? "#85D3D4" : "#857263",
                }}
              >
                {allowReshare ? (
                  <>
                    <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Reshare</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Reshare off</span>
                  </>
                )}
              </button>
            </div>

            {statusNote && (
              <p className="text-xs text-[#F2A93B]" role="status">
                {statusNote}
              </p>
            )}
          </div>

          {/* Frame comments list */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            <p className="text-xs font-mono uppercase tracking-wider text-[#857263]">
              Frame Comments ({comments.length})
            </p>

            {loadingComments ? (
              <div className="space-y-2">
                <div className="skeleton h-10 rounded-xl" />
                <div className="skeleton h-10 rounded-xl" />
              </div>
            ) : comments.length === 0 ? (
              <p className="text-xs text-[#857263] py-4">
                No comments on this frame yet. Leave a note for the circle.
              </p>
            ) : (
              comments.map((c) => {
                const author =
                  typeof c.created_by === "object" && c.created_by !== null
                    ? c.created_by.first_name || c.created_by.email.split("@")[0]
                    : "Friend";
                return (
                  <div
                    key={c.id}
                    className="rounded-xl px-3.5 py-2.5 bg-[#221913] border border-[#F2A93B]/12"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-semibold text-[#F2A93B]">{author}</span>
                      <span className="text-[11px] text-[#857263] font-mono">
                        {new Date(c.date_created).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                        })}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-[#F7F1E8] leading-relaxed">
                      {c.content}
                    </p>
                  </div>
                );
              })
            )}
          </div>

          {/* Add comment */}
          <form
            onSubmit={handlePostComment}
            className="p-3 border-t border-[#F2A93B]/15 flex items-center gap-2 bg-[#130E0B]"
          >
            <input
              type="text"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Comment on this frame…"
              aria-label="Comment on this frame"
              className="flex-1 rounded-xl px-3.5 min-h-[44px] text-base sm:text-sm bg-[#221913] border border-[#F2A93B]/20 text-[#F7F1E8] placeholder:text-[#857263] outline-none focus:border-[#F2A93B]"
            />
            <button
              type="submit"
              disabled={postingComment || !commentText.trim()}
              className="inline-flex items-center justify-center gap-1.5 px-4 min-h-[44px] rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-opacity disabled:opacity-45"
              style={{
                background: "linear-gradient(135deg, #F2A93B, #E85D3F)",
                color: "#130E0B",
              }}
            >
              <Send className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{postingComment ? "…" : "Post"}</span>
            </button>
          </form>
        </aside>
      </motion.div>
    </AnimatePresence>
  );
}
