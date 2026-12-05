"use client";

import {
  useState, useRef, useCallback, type ChangeEvent, type FormEvent,
} from "react";
import { motion, AnimatePresence } from "framer-motion";
import { directus, createItem, uploadFiles } from "@/lib/directus";
import { VoiceRecorder } from "@/components/voice-recorder";

type EntryType = "text" | "voice" | "photo" | "video" | "reaction";

type StickyColor = "sand" | "mint" | "rose" | "sky" | "lilac" | "graphite" | "custom";

const QUICK_REACTIONS = ["❤️", "😂", "😮", "😭", "🔥", "✨", "🎉", "👏", "🥺", "😍"];

type Props = {
  memoryId: string;
  onEntryAdded?: () => void;
};

export function ThreadComposer({ memoryId, onEntryAdded }: Props) {
  const [type, setType] = useState<EntryType>("text");
  const STICKY_COLORS: { value: StickyColor; label: string; chip: string }[] = [
    { value: "sand", label: "Sand", chip: "rgba(200,169,110,0.22)" },
    { value: "mint", label: "Mint", chip: "rgba(115,158,105,0.22)" },
    { value: "rose", label: "Rose", chip: "rgba(192,77,51,0.22)" },
    { value: "sky", label: "Sky", chip: "rgba(77,122,192,0.22)" },
    { value: "lilac", label: "Lilac", chip: "rgba(137,107,166,0.22)" },
    { value: "graphite", label: "Graphite", chip: "rgba(160,160,160,0.16)" },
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
  const [isFuture, setIsFuture] = useState(false);
  const [unlockDate, setUnlockDate] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);

  const minDate = new Date();
  minDate.setDate(minDate.getDate() + 1);
  const minDateStr = minDate.toISOString().split("T")[0];

  const reset = useCallback(() => {
    setText("");
    setVoiceBlob(null);
    setPhotos([]);
    photoPreviews.forEach(URL.revokeObjectURL);
    setPhotoPreviews([]);
    setPhotoMax(4);
    setIsFuture(false);
    setUnlockDate("");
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
          content: type === "text" || type === "reaction" ? (text || null) : null,
          voice_note: voiceNoteId,
          photos: photoIds,
          sticky_color: stickyValue,
          is_future_message: isFuture,
          unlock_date: isFuture && unlockDate ? new Date(unlockDate).toISOString() : null,
        })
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
          is_future_message: false,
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
      : false) &&
    (!isFuture || !!unlockDate);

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
            className="overflow-hidden"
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
                  className="w-full rounded-xl px-4 py-3 text-sm leading-relaxed outline-none resize-none transition-all duration-200"
                  style={{
                    background: "rgba(45,36,25,0.6)",
                    border: "1px solid rgba(200,169,110,0.15)",
                    color: "#f0ebe6",
                    fontFamily: "var(--font-playfair), serif",
                  }}
                  onFocus={(e) => {
                    e.currentTarget.style.borderColor = "#c8a96e";
                    e.currentTarget.style.boxShadow = "0 0 0 2px rgba(200,169,110,0.1)";
                  }}
                  onBlur={(e) => {
                    e.currentTarget.style.borderColor = "rgba(200,169,110,0.15)";
                    e.currentTarget.style.boxShadow = "none";
                  }}
                  autoFocus
                />
              )}

              {/* Voice recorder */}
              {type === "voice" && (
                <VoiceRecorder
                  onRecorded={(blob) => setVoiceBlob(blob)}
                />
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
                  <div className="flex flex-wrap gap-2">
                    {STICKY_COLORS.map((c) => (
                      <button
                        key={c.value}
                        type="button"
                        onClick={() => setStickyColor(c.value)}
                        aria-pressed={stickyColor === c.value}
                        className="px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-200"
                        style={{
                          background: c.chip,
                          border:
                            stickyColor === c.value
                              ? "1px solid rgba(200,169,110,0.35)"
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
                      className="px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-200"
                      style={{
                        background: "rgba(45,36,25,0.4)",
                        border:
                          stickyColor === "custom"
                            ? "1px solid rgba(200,169,110,0.35)"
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
                      className="w-full rounded-lg px-3 py-2 text-sm outline-none"
                      style={{
                        background: "rgba(45,36,25,0.4)",
                        border: "1px solid rgba(200,169,110,0.12)",
                        color: "#c0b0a2",
                        fontFamily: "var(--font-inter), sans-serif",
                      }}
                      aria-label="Custom sticky color hex"
                    />
                  )}
                </div>
              )}

              {/* Photo upload */}
              {type === "photo" && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-4">
                    <p className="text-xs" style={{ color: "#9c8878", fontFamily: "var(--font-inter), sans-serif" }}>
                      How many images
                    </p>
                    <div className="flex items-center gap-2">
                      {[1, 2, 3, 4, 5, 6].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setPhotoMax(n)}
                          aria-pressed={photoMax === n}
                          className="px-2.5 py-1 rounded-full text-xs font-medium"
                          style={{
                            background:
                              photoMax === n
                                ? "rgba(200,169,110,0.18)"
                                : "rgba(45,36,25,0.5)",
                            border:
                              photoMax === n
                                ? "1px solid rgba(200,169,110,0.35)"
                                : "1px solid rgba(200,169,110,0.12)",
                            color: photoMax === n ? "#c8a96e" : "#7a6650",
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
                      className="w-full py-8 rounded-xl flex flex-col items-center gap-2 transition-all duration-200"
                      style={{
                        background: "rgba(45,36,25,0.4)",
                        border: "2px dashed rgba(200,169,110,0.2)",
                        color: "#7a6650",
                        fontFamily: "var(--font-inter), sans-serif",
                      }}
                    >
                      <span className="text-3xl" aria-hidden="true">📷</span>
                      <span className="text-sm">Tap to choose photos (up to {photoMax})</span>
                    </button>
                  ) : (
                    <div className="grid grid-cols-4 gap-2">
                      {photoPreviews.map((url, i) => (
                        <div key={url} className="relative aspect-square rounded-lg overflow-hidden">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={url} alt="" className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => removePhoto(i)}
                            aria-label={`Remove photo ${i + 1}`}
                            className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full flex items-center justify-center text-xs"
                            style={{ background: "rgba(26,20,16,0.8)", color: "#f0ebe6" }}
                          >
                            ×
                          </button>
                        </div>
                      ))}
                      {photoPreviews.length < photoMax && (
                        <button
                          type="button"
                          onClick={() => photoInputRef.current?.click()}
                          className="aspect-square rounded-lg flex items-center justify-center text-2xl"
                          style={{
                            background: "rgba(45,36,25,0.4)",
                            border: "2px dashed rgba(200,169,110,0.2)",
                            color: "#5c4d37",
                          }}
                          aria-label="Add more photos"
                        >
                          +
                        </button>
                      )}
                    </div>
                  )}
                  {/* Optional caption */}
                  <input
                    id="thread-photo-caption"
                    type="text"
                    placeholder="Add a caption (optional)"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    className="w-full rounded-lg px-3 py-2 text-sm outline-none"
                    style={{
                      background: "rgba(45,36,25,0.4)",
                      border: "1px solid rgba(200,169,110,0.12)",
                      color: "#c0b0a2",
                      fontFamily: "var(--font-inter), sans-serif",
                    }}
                  />
                </div>
              )}

              {/* Video upload */}
              {type === "video" && (
                <div className="space-y-3">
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
                      className="w-full py-8 rounded-xl flex flex-col items-center gap-2 transition-all duration-200"
                      style={{
                        background: "rgba(45,36,25,0.4)",
                        border: "2px dashed rgba(200,169,110,0.2)",
                        color: "#7a6650",
                        fontFamily: "var(--font-inter), sans-serif",
                      }}
                    >
                      <span className="text-3xl" aria-hidden="true">🎥</span>
                      <span className="text-sm">Tap to choose a video</span>
                    </button>
                  ) : (
                    <div className="relative aspect-video rounded-lg overflow-hidden bg-black">
                      <video src={photoPreviews[0]} controls className="w-full h-full object-contain" />
                      <button
                        type="button"
                        onClick={() => removePhoto(0)}
                        aria-label="Remove video"
                        className="absolute top-2 right-2 w-6 h-6 rounded-full flex items-center justify-center text-sm font-bold shadow-lg transition-transform hover:scale-110"
                        style={{ background: "rgba(220,53,69,0.9)", color: "#fff" }}
                      >
                        ×
                      </button>
                    </div>
                  )}
                  {/* Optional caption */}
                  <input
                    id="thread-video-caption"
                    type="text"
                    placeholder="Add a caption (optional)"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    className="w-full rounded-lg px-3 py-2 text-sm outline-none"
                    style={{
                      background: "rgba(45,36,25,0.4)",
                      border: "1px solid rgba(200,169,110,0.12)",
                      color: "#c0b0a2",
                      fontFamily: "var(--font-inter), sans-serif",
                    }}
                  />
                </div>
              )}

              {/* Reaction grid */}
              {type === "reaction" && (
                <div
                  className="grid grid-cols-5 gap-2"
                  role="group"
                  aria-label="Choose a reaction"
                >
                  {QUICK_REACTIONS.map((emoji) => (
                    <motion.button
                      key={emoji}
                      id={`reaction-${emoji.codePointAt(0)}`}
                      whileHover={{ scale: 1.3 }}
                      whileTap={{ scale: 0.9 }}
                      onClick={() => handleReaction(emoji)}
                      disabled={isSubmitting}
                      className="text-2xl py-2 rounded-xl transition-colors"
                      style={{ background: "rgba(45,36,25,0.5)" }}
                      aria-label={`React with ${emoji}`}
                    >
                      {emoji}
                    </motion.button>
                  ))}
                </div>
              )}

              {/* Future message toggle */}
              {type !== "reaction" && (
                <div className="mt-3 flex items-center justify-between">
                  <button
                    type="button"
                    id="future-message-toggle"
                    onClick={() => setIsFuture(!isFuture)}
                    className="flex items-center gap-2 text-xs transition-colors"
                    style={{
                      color: isFuture ? "#c8a96e" : "#5c4d37",
                      fontFamily: "var(--font-inter), sans-serif",
                    }}
                    aria-pressed={isFuture}
                  >
                    <div
                      className="w-8 h-4 rounded-full flex items-center transition-all duration-200 px-0.5"
                      style={{
                        background: isFuture ? "#c8a96e" : "rgba(200,169,110,0.15)",
                      }}
                    >
                      <div
                        className="w-3 h-3 rounded-full bg-white transition-transform duration-200"
                        style={{ transform: isFuture ? "translateX(16px)" : "translateX(0)" }}
                      />
                    </div>
                    ✉️ Future message
                  </button>

                  {isFuture && (
                    <input
                      id="future-unlock-date"
                      type="date"
                      min={minDateStr}
                      value={unlockDate}
                      onChange={(e) => setUnlockDate(e.target.value)}
                      className="text-xs rounded-lg px-2 py-1 outline-none"
                      style={{
                        background: "rgba(45,36,25,0.6)",
                        border: "1px solid rgba(200,169,110,0.2)",
                        color: "#c8a96e",
                        colorScheme: "dark",
                        fontFamily: "var(--font-inter), sans-serif",
                      }}
                      required={isFuture}
                      aria-label="Unlock date for future message"
                    />
                  )}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Bottom bar ───────────────────────────────────────────────────── */}
      <div className="flex items-center gap-2 px-4 py-3">
        {/* Type selector buttons */}
        {(["text", "voice", "photo", "video", "reaction"] as EntryType[]).map((t) => {
          const icons: Record<EntryType, string> = {
            text: "✍️", voice: "🎙️", photo: "📷", video: "🎥", reaction: "❤️",
          };
          const labels: Record<EntryType, string> = {
            text: "Text", voice: "Voice", photo: "Photo", video: "Video", reaction: "React",
          };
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
              className="flex items-center gap-1 px-3 py-1.5 rounded-full text-xs transition-all duration-200"
              style={{
                background: isActive
                  ? "rgba(200,169,110,0.18)"
                  : "rgba(45,36,25,0.5)",
                color: isActive ? "#c8a96e" : "#7a6650",
                fontFamily: "var(--font-inter), sans-serif",
                border: `1px solid ${isActive ? "rgba(200,169,110,0.3)" : "transparent"}`,
              }}
              aria-label={`${labels[t]} entry`}
              aria-pressed={isActive}
            >
              <span aria-hidden="true">{icons[t]}</span>
              <span className="hidden sm:inline">{labels[t]}</span>
            </button>
          );
        })}

        {/* Spacer */}
        <div className="flex-1" />

        {/* Cancel / Submit */}
        {isExpanded && type !== "reaction" && (
          <>
            <button
              type="button"
              onClick={reset}
              className="px-3 py-1.5 rounded-full text-xs"
              style={{
                color: "#5c4d37",
                fontFamily: "var(--font-inter), sans-serif",
              }}
            >
              Cancel
            </button>
            <motion.button
              id="thread-submit-btn"
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={handleSubmit}
              disabled={!canSubmit}
              className="px-4 py-1.5 rounded-full text-xs font-semibold transition-all duration-200"
              style={{
                background: canSubmit
                  ? "linear-gradient(135deg, #c8a96e, #dba462)"
                  : "rgba(200,169,110,0.2)",
                color: canSubmit ? "#1a1410" : "#5c4d37",
                cursor: canSubmit ? "pointer" : "not-allowed",
                fontFamily: "var(--font-inter), sans-serif",
              }}
              aria-label="Post entry"
            >
              {isSubmitting ? "Posting…" : "Post →"}
            </motion.button>
          </>
        )}
      </div>
    </div>
  );
}
