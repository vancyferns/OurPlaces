"use client";

import {
  useState, useRef, useCallback, type ChangeEvent, type FormEvent,
} from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  directus,
  createItem,
  uploadFiles,
  type DirectusUser,
  type MemoryRole,
} from "@/lib/directus";
import {
  Camera,
  Check,
  Heart,
  Lock,
  Mic,
  PenLine,
  Plus,
  Send,
  Video,
  X,
  type LucideIcon,
} from "lucide-react";
import { VoiceRecorder } from "@/components/voice-recorder";

type EntryType = "text" | "voice" | "photo" | "video" | "reaction";

type StickyColor = "sand" | "mint" | "rose" | "sky" | "lilac" | "graphite" | "custom";

const QUICK_REACTIONS = ["❤️", "😂", "😮", "😭", "🔥", "✨", "🎉", "👏", "🥺", "😍"];

type Props = {
  memoryId: string;
  myRole?: MemoryRole;
  onEntryAdded?: () => void;
  audienceUsers?: DirectusUser[];
};

export function ThreadComposer({
  memoryId,
  myRole = "owner",
  onEntryAdded,
  audienceUsers = [],
}: Props) {
  const canUploadMedia = myRole === "owner" || myRole === "collaborator";
  const allowedEntryTypes: EntryType[] = canUploadMedia
    ? ["text", "voice", "photo", "video", "reaction"]
    : ["text", "reaction"];
  const [type, setType] = useState<EntryType>("text");
  const STICKY_COLORS: { value: StickyColor; label: string; chip: string }[] = [
    { value: "sand", label: "Marigold", chip: "rgba(242,169,59,0.22)" },
    { value: "mint", label: "Sage", chip: "rgba(110,159,102,0.22)" },
    { value: "rose", label: "Coral", chip: "rgba(232,93,63,0.22)" },
    { value: "sky", label: "Teal", chip: "rgba(45,149,150,0.22)" },
    { value: "lilac", label: "Iris", chip: "rgba(154,123,184,0.22)" },
    { value: "graphite", label: "Walnut", chip: "rgba(133,114,99,0.18)" },
  ];

  const [stickyColor, setStickyColor] = useState<StickyColor>("sand");
  const [customStickyHex, setCustomStickyHex] = useState<string>("#c8a96e");
  const stickyValue = stickyColor === "custom" ? customStickyHex : stickyColor;

  const [photoMax, setPhotoMax] = useState<number>(4);
  const [isExpanded, setIsExpanded] = useState(false);
  const [text, setText] = useState("");
  const [voiceBlob, setVoiceBlob] = useState<Blob | null>(null);
  const [photos, setPhotos] = useState<File[]>([]);
  const [photoPreviews, setPhotoPreviews] = useState<string[]>([]);
  const [allowedUserIds, setAllowedUserIds] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);

  const reset = useCallback(() => {
    setText("");
    setVoiceBlob(null);
    setPhotos([]);
    photoPreviews.forEach(URL.revokeObjectURL);
    setPhotoPreviews([]);
    setPhotoMax(4);
    setAllowedUserIds([]);
    setError(null);
    setIsExpanded(false);
  }, [photoPreviews]);

  function handlePhotoChange(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []).slice(0, photoMax);
    const previews = files.map((f) => URL.createObjectURL(f));
    setPhotos(files);
    setPhotoPreviews(previews);
  }

  function removePhoto(i: number) {
    URL.revokeObjectURL(photoPreviews[i]);
    setPhotos((p) => p.filter((_, idx) => idx !== i));
    setPhotoPreviews((p) => p.filter((_, idx) => idx !== i));
  }

  function handleVideoChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotos([file]); // reuse photos state for the single video
    setPhotoPreviews([URL.createObjectURL(file)]);
  }

  async function handleSubmit(e?: FormEvent) {
    e?.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      let voiceNoteId: string | null = null;
      let photoIds: string[] = [];

      // Upload voice note
      if (type === "voice" && voiceBlob) {
        const fd = new FormData();
        fd.append("file", voiceBlob, `voice-${Date.now()}.webm`);
        const uploaded = await directus.request(uploadFiles(fd));
        const file = Array.isArray(uploaded) ? uploaded[0] : uploaded;
        voiceNoteId = (file as { id: string }).id;
      }

      // Upload photos or video
      if ((type === "photo" || type === "video") && photos.length > 0) {
        const fd = new FormData();
        photos.forEach((f) => fd.append("file", f, f.name));
        const uploaded = await directus.request(uploadFiles(fd));
        const files = Array.isArray(uploaded) ? uploaded : [uploaded];
        photoIds = files.map((f) => (f as { id: string }).id);
      }

      await directus.request(
        createItem("thread_entries", {
          memory_id: memoryId,
          type,
          content: type === "text" || type === "reaction" || type === "photo" || type === "video" ? (text || null) : null,
          voice_note: voiceNoteId,
          photos: photoIds,
          sticky_color: stickyValue,
          allowed_user_ids: allowedUserIds.length > 0 ? allowedUserIds : null,
        } as Record<string, unknown>)
      );

      reset();
      onEntryAdded?.();
    } catch (err: unknown) {
      const msg =
        (err as { errors?: { message: string }[] })?.errors?.[0]?.message ??
        "Failed to post entry. Is Directus running?";
      setError(msg);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleReaction(emoji: string) {
    setIsSubmitting(true);
    setError(null);
    try {
      await directus.request(
        createItem("thread_entries", {
          memory_id: memoryId,
          type: "reaction",
          content: emoji,
        })
      );
      setIsExpanded(false);
      onEntryAdded?.();
    } catch {
      setError("Couldn't post reaction.");
    } finally {
      setIsSubmitting(false);
    }
  }

  const canSubmit =
    !isSubmitting &&
    (type === "text"
      ? text.trim().length > 0
      : type === "voice"
      ? !!voiceBlob
      : type === "photo"
      ? photos.length > 0
      : type === "video"
      ? photos.length === 1
      : false);

  return (
    <div
      style={{
        background: "rgba(26,20,16,0.92)",
        backdropFilter: "blur(20px)",
        WebkitBackdropFilter: "blur(20px)",
        borderTop: "1px solid rgba(200,169,110,0.12)",
      }}
    >
      {/* ── Error ───────────────────────────────────────────────────────── */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="px-4 pt-2 overflow-hidden"
          >
            <p
              className="text-xs px-3 py-2 rounded-lg"
              style={{
                background: "rgba(192,77,51,0.1)",
                color: "#e8917a",
                fontFamily: "var(--font-inter), sans-serif",
              }}
              role="alert"
            >
              {error}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Expanded input area ──────────────────────────────────────────── */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-y-auto max-h-[62dvh]"
          >
            <div className="px-4 pt-4 pb-2">
              {/* Text input */}
              {type === "text" && (
                <textarea
                  id="thread-text-input"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Add to the thread…"
                  rows={3}
                  className="w-full rounded-xl px-4 py-3 text-base sm:text-sm leading-relaxed outline-none resize-none transition-all duration-200 mb-3"
                  style={{
                    background: "rgba(45,36,25,0.6)",
                    border: "1px solid rgba(200,169,110,0.18)",
                    color: "#f0ebe6",
                    fontFamily: "var(--font-playfair), serif",
                  }}
                  onFocus={(e) => {
                    e.currentTarget.style.borderColor = "#c8a96e";
                    e.currentTarget.style.boxShadow = "0 0 0 2px rgba(200,169,110,0.1)";
                  }}
                  onBlur={(e) => {
                    e.currentTarget.style.borderColor = "rgba(200,169,110,0.18)";
                    e.currentTarget.style.boxShadow = "none";
                  }}
                />
              )}

              {/* Voice recorder */}
              {type === "voice" && (
                <div className="mb-3">
                  <VoiceRecorder
                    onRecorded={(blob) => setVoiceBlob(blob)}
                  />
                </div>
              )}

              {/* Sticky note customization */}
              {type !== "reaction" && (
                <div className="space-y-2 mb-3">
                  <p
                    className="text-xs"
                    style={{ color: "#9c8878", fontFamily: "var(--font-inter), sans-serif" }}
                  >
                    Sticky note color
                  </p>
                  <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                    {STICKY_COLORS.map((c) => (
                      <button
                        key={c.value}
                        type="button"
                        onClick={() => setStickyColor(c.value)}
                        aria-pressed={stickyColor === c.value}
                        className="px-3.5 min-h-[38px] rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-all duration-150"
                        style={{
                          background: c.chip,
                          border:
                            stickyColor === c.value
                              ? "1px solid rgba(200,169,110,0.45)"
                              : "1px solid rgba(200,169,110,0.12)",
                          color: stickyColor === c.value ? "#f0ebe6" : "#c0b0a2",
                          fontFamily: "var(--font-inter), sans-serif",
                        }}
                      >
                        {c.label}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setStickyColor("custom")}
                      aria-pressed={stickyColor === "custom"}
                      className="px-3.5 min-h-[38px] rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-all duration-150"
                      style={{
                        background: "rgba(45,36,25,0.4)",
                        border:
                          stickyColor === "custom"
                            ? "1px solid rgba(200,169,110,0.45)"
                            : "1px solid rgba(200,169,110,0.12)",
                        color: stickyColor === "custom" ? "#f0ebe6" : "#c0b0a2",
                        fontFamily: "var(--font-inter), sans-serif",
                      }}
                    >
                      Custom
                    </button>
                  </div>
                  {stickyColor === "custom" && (
                    <input
                      type="text"
                      inputMode="text"
                      value={customStickyHex}
                      onChange={(e) => setCustomStickyHex(e.target.value)}
                      placeholder="#RRGGBB"
                      className="w-full rounded-xl px-3.5 py-2.5 text-base sm:text-sm outline-none"
                      style={{
                        background: "rgba(45,36,25,0.45)",
                        border: "1px solid rgba(200,169,110,0.15)",
                        color: "#f0ebe6",
                        fontFamily: "var(--font-inter), sans-serif",
                      }}
                      aria-label="Custom sticky color hex"
                    />
                  )}
                </div>
              )}

              {/* Photo upload */}
              {type === "photo" && (
                <div className="space-y-3 mb-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs" style={{ color: "#9c8878", fontFamily: "var(--font-inter), sans-serif" }}>
                      Max photos
                    </p>
                    <div className="flex items-center gap-1.5">
                      {[1, 2, 3, 4, 5, 6].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setPhotoMax(n)}
                          aria-pressed={photoMax === n}
                          className="min-w-[36px] min-h-[36px] rounded-xl text-xs font-medium"
                          style={{
                            background:
                              photoMax === n
                                ? "rgba(200,169,110,0.2)"
                                : "rgba(45,36,25,0.5)",
                            border:
                              photoMax === n
                                ? "1px solid rgba(200,169,110,0.4)"
                                : "1px solid rgba(200,169,110,0.12)",
                            color: photoMax === n ? "#c8a96e" : "#9c8878",
                            fontFamily: "var(--font-inter), sans-serif",
                          }}
                        >
                          {n}
                        </button>
                      ))}
                    </div>
                  </div>

                  <input
                    ref={photoInputRef}
                    id="thread-photo-input"
                    type="file"
                    accept="image/*"
                    multiple
                    className="sr-only"
                    onChange={handlePhotoChange}
                    aria-label={`Upload up to ${photoMax} photos`}
                  />
                  {photoPreviews.length === 0 ? (
                    <button
                      type="button"
                      onClick={() => photoInputRef.current?.click()}
                      className="w-full py-7 rounded-xl flex flex-col items-center gap-2 transition-all duration-200 active:scale-[0.99]"
                      style={{
                        background: "rgba(45,36,25,0.4)",
                        border: "2px dashed rgba(200,169,110,0.22)",
                        color: "#c0b0a2",
                        fontFamily: "var(--font-inter), sans-serif",
                      }}
                    >
                      <Camera className="w-7 h-7 text-[#F2A93B]" aria-hidden="true" />
                      <span className="text-sm">Tap to choose photos (up to {photoMax})</span>
                    </button>
                  ) : (
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                      {photoPreviews.map((url, i) => (
                        <div key={url} className="relative aspect-square rounded-lg overflow-hidden">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={url} alt="" className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => removePhoto(i)}
                            aria-label={`Remove photo ${i + 1}`}
                            className="absolute top-1 right-1 w-8 h-8 rounded-full flex items-center justify-center"
                            style={{ background: "rgba(26,20,16,0.85)", color: "#f0ebe6" }}
                          >
                            <X className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      ))}
                      {photoPreviews.length < photoMax && (
                        <button
                          type="button"
                          onClick={() => photoInputRef.current?.click()}
                          className="aspect-square rounded-lg flex items-center justify-center"
                          style={{
                            background: "rgba(45,36,25,0.4)",
                            border: "2px dashed rgba(200,169,110,0.2)",
                            color: "#9c8878",
                          }}
                          aria-label="Add more photos"
                        >
                          <Plus className="w-6 h-6" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  )}
                  <input
                    id="thread-photo-caption"
                    type="text"
                    placeholder="Add a caption (optional)"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    className="w-full rounded-xl px-3.5 py-2.5 text-base sm:text-sm outline-none"
                    style={{
                      background: "rgba(45,36,25,0.45)",
                      border: "1px solid rgba(200,169,110,0.15)",
                      color: "#f0ebe6",
                      fontFamily: "var(--font-inter), sans-serif",
                    }}
                  />
                </div>
              )}

              {/* Video upload */}
              {type === "video" && (
                <div className="space-y-3 mb-2">
                  <input
                    ref={photoInputRef}
                    id="thread-video-input"
                    type="file"
                    accept="video/*"
                    className="sr-only"
                    onChange={handleVideoChange}
                    aria-label="Upload video"
                  />
                  {photoPreviews.length === 0 ? (
                    <button
                      type="button"
                      onClick={() => photoInputRef.current?.click()}
                      className="w-full py-7 rounded-xl flex flex-col items-center gap-2 transition-all duration-200 active:scale-[0.99]"
                      style={{
                        background: "rgba(45,36,25,0.4)",
                        border: "2px dashed rgba(200,169,110,0.22)",
                        color: "#c0b0a2",
                        fontFamily: "var(--font-inter), sans-serif",
                      }}
                    >
                      <Video className="w-7 h-7 text-[#F2A93B]" aria-hidden="true" />
                      <span className="text-sm">Tap to choose a video</span>
                    </button>
                  ) : (
                    <div className="relative aspect-video rounded-lg overflow-hidden bg-black">
                      <video src={photoPreviews[0]} controls className="w-full h-full object-contain" />
                      <button
                        type="button"
                        onClick={() => removePhoto(0)}
                        aria-label="Remove video"
                        className="absolute top-2 right-2 w-9 h-9 rounded-full flex items-center justify-center shadow-lg"
                        style={{ background: "rgba(192,77,51,0.92)", color: "#fff" }}
                      >
                        <X className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  )}
                  <input
                    id="thread-video-caption"
                    type="text"
                    placeholder="Add a caption (optional)"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    className="w-full rounded-xl px-3.5 py-2.5 text-base sm:text-sm outline-none"
                    style={{
                      background: "rgba(45,36,25,0.45)",
                      border: "1px solid rgba(200,169,110,0.15)",
                      color: "#f0ebe6",
                      fontFamily: "var(--font-inter), sans-serif",
                    }}
                  />
                </div>
              )}

              {/* Reaction grid */}
              {type === "reaction" && (
                <div
                  className="grid grid-cols-5 gap-2 pb-1"
                  role="group"
                  aria-label="Choose a reaction"
                >
                  {QUICK_REACTIONS.map((emoji) => (
                    <motion.button
                      key={emoji}
                      id={`reaction-${emoji.codePointAt(0)}`}
                      whileTap={{ scale: 0.9 }}
                      onClick={() => handleReaction(emoji)}
                      disabled={isSubmitting}
                      className="text-2xl min-h-[48px] rounded-xl transition-colors"
                      style={{ background: "rgba(45,36,25,0.55)" }}
                      aria-label={`React with ${emoji}`}
                    >
                      {emoji}
                    </motion.button>
                  ))}
                </div>
              )}

              {/* Optional per-entry/asset friend restriction */}
              {type !== "reaction" && audienceUsers.length > 0 && (
                <div className="mt-3 pt-3" style={{ borderTop: "1px solid rgba(200,169,110,0.1)" }}>
                  <p
                    className="flex items-center gap-1.5 text-xs mb-2"
                    style={{ color: "#9c8878", fontFamily: "var(--font-inter), sans-serif" }}
                  >
                    <Lock className="w-3.5 h-3.5 text-[#F2A93B] shrink-0" aria-hidden="true" />
                    <span>Asset access (optional — leave unselected for everyone in this memory):</span>
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {audienceUsers.map((u) => {
                      const active = allowedUserIds.includes(u.id);
                      const label = u.first_name || u.email.split("@")[0];
                      return (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() =>
                            setAllowedUserIds((prev) =>
                              prev.includes(u.id) ? prev.filter((id) => id !== u.id) : [...prev, u.id]
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-3 min-h-[40px] rounded-xl text-xs transition-all"
                          style={{
                            background: active ? "rgba(85,122,77,0.3)" : "rgba(45,36,25,0.55)",
                            border: active
                              ? "1px solid rgba(115,158,105,0.55)"
                              : "1px solid rgba(200,169,110,0.14)",
                            color: active ? "#dde8d9" : "#c0b0a2",
                            fontFamily: "var(--font-inter), sans-serif",
                          }}
                        >
                          {active && <Check className="w-3 h-3 text-[#B4D8AE]" aria-hidden="true" />}
                          <span>{label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Bottom bar ───────────────────────────────────────────────────── */}
      <div
        className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 pt-2 pb-[max(0.6rem,env(safe-area-inset-bottom))]"
        style={{ background: "rgba(19,14,11,0.96)", borderTop: "1px solid rgba(242,169,59,0.16)" }}
      >
        {/* Type selector buttons */}
        <div className="flex items-center gap-1 sm:gap-2 flex-1 min-w-0">
          {allowedEntryTypes.map((t) => {
            const icons: Record<EntryType, LucideIcon> = {
              text: PenLine,
              voice: Mic,
              photo: Camera,
              video: Video,
              reaction: Heart,
            };
            const labels: Record<EntryType, string> = {
              text: "Note", voice: "Voice", photo: "Photo", video: "Video", reaction: "React",
            };
            const Icon = icons[t];
            const isActive = type === t && isExpanded;
            return (
              <button
                key={t}
                id={`composer-${t}-btn`}
                type="button"
                onClick={() => {
                  setType(t);
                  setIsExpanded(type !== t || !isExpanded);
                }}
                className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-2 sm:px-3 min-h-[44px] rounded-xl text-xs transition-all duration-150 active:scale-95"
                style={{
                  background: isActive
                    ? "rgba(242,169,59,0.22)"
                    : "rgba(34,25,19,0.85)",
                  color: isActive ? "#F2A93B" : "#B3A293",
                  border: `1px solid ${isActive ? "rgba(242,169,59,0.42)" : "rgba(242,169,59,0.12)"}`,
                }}
                aria-label={`${labels[t]} entry`}
                aria-pressed={isActive}
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
                <span className="hidden sm:inline">{labels[t]}</span>
              </button>
            );
          })}
        </div>

        {/* Cancel / Submit */}
        {isExpanded && type !== "reaction" && (
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={reset}
              className="px-3 min-h-[44px] rounded-xl text-xs text-[#857263]"
            >
              Cancel
            </button>
            <motion.button
              id="thread-submit-btn"
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={handleSubmit}
              disabled={!canSubmit}
              className="inline-flex items-center gap-1.5 px-4 min-h-[44px] rounded-xl text-xs font-semibold transition-all duration-150 whitespace-nowrap"
              style={{
                background: canSubmit
                  ? "linear-gradient(135deg, #F2A93B, #E85D3F)"
                  : "rgba(242,169,59,0.2)",
                color: canSubmit ? "#130E0B" : "#857263",
                cursor: canSubmit ? "pointer" : "not-allowed",
              }}
              aria-label="Post entry"
            >
              <span>{isSubmitting ? "Posting…" : "Post"}</span>
              {!isSubmitting && <Send className="w-3.5 h-3.5" aria-hidden="true" />}
            </motion.button>
          </div>
        )}
      </div>
    </div>
  );
}
