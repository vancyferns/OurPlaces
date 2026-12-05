"use client";

import { useEffect, useRef, useState, useCallback, type ChangeEvent, type FormEvent } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  directus,
  createItem,
  uploadFiles,
  latLngToGeoPoint,
  fetchFriendsData,
  getCloudinaryStatus,
  type DirectusUser,
  type VisibilityMode,
  type CloudinaryStatus,
} from "@/lib/directus";
import { MiniMapPicker } from "@/components/mini-map-picker";
import { ImageCropModal } from "@/components/image-crop-modal";
import { useSound } from "@/contexts/sound-context";

// ─── Types ────────────────────────────────────────────────────────────────────

type Category = "school" | "travel" | "birthday" | "university" | "everyday";

type FormState = {
  title: string;
  description: string;
  date: string;
  category: Category;
  location: { lat: number; lng: number } | null;
  locationName: string;
  /** Optional user-selected color for the memory card/cover theme */
  memoryColor: string;
  visibility: VisibilityMode;
  sharedWith: string[];
  // croppedBlob holds the canvas-cropped image ready for upload
  croppedBlob: Blob | null;
  coverPreview: string; // object URL for the cropped preview
};

const CATEGORIES: { value: Category; label: string; icon: string; color: string }[] = [
  { value: "everyday", label: "Everyday", icon: "☀️", color: "rgba(200,169,110,0.15)" },
  { value: "travel", label: "Travel", icon: "✈️", color: "rgba(115,158,105,0.15)" },
  { value: "birthday", label: "Birthday", icon: "🎂", color: "rgba(192,77,51,0.15)" },
  { value: "school", label: "School", icon: "🏫", color: "rgba(85,122,77,0.15)" },
  { value: "university", label: "University", icon: "🎓", color: "rgba(200,169,110,0.15)" },
];

const MEMORY_COLORS: { value: string; label: string; chip: string; text: string }[] = [
  { value: "sand", label: "Sand", chip: "rgba(200,169,110,0.22)", text: "#c8a96e" },
  { value: "mint", label: "Mint", chip: "rgba(115,158,105,0.22)", text: "#8bc28b" },
  { value: "rose", label: "Rose", chip: "rgba(192,77,51,0.22)", text: "#e8917a" },
  { value: "sky", label: "Sky", chip: "rgba(77,122,192,0.22)", text: "#9cc0ff" },
  { value: "lilac", label: "Lilac", chip: "rgba(137,107,166,0.22)", text: "#d3b7ff" },
  { value: "graphite", label: "Graphite", chip: "rgba(160,160,160,0.16)", text: "#cfcfcf" },
  { value: "custom", label: "Custom", chip: "rgba(45,36,25,0.4)", text: "#c0b0a2" },
];

const INITIAL_STATE: FormState = {
  title: "",
  description: "",
  date: new Date().toISOString().split("T")[0],
  category: "everyday",
  location: null,
  locationName: "",
  memoryColor: "sand",
  visibility: "selected_friends",
  sharedWith: [],
  croppedBlob: null,
  coverPreview: "",
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

const inputStyle: React.CSSProperties = {
  background: "rgba(26,20,16,0.55)",
  border: "1px solid rgba(200,169,110,0.18)",
  color: "#f0ebe6",
  fontFamily: "var(--font-inter), sans-serif",
};

const inputFocusHandlers = {
  onFocus: (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    e.currentTarget.style.borderColor = "#c8a96e";
    e.currentTarget.style.boxShadow = "0 0 0 3px rgba(200,169,110,0.12)";
  },
  onBlur: (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    e.currentTarget.style.borderColor = "rgba(200,169,110,0.18)";
    e.currentTarget.style.boxShadow = "none";
  },
};

// ─── Component ────────────────────────────────────────────────────────────────

export function CreateMemoryForm() {
  const router = useRouter();
  const { playSuccess } = useSound();

  const [form, setForm] = useState<FormState>(INITIAL_STATE);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [rawPreview, setRawPreview] = useState<string | null>(null);

  const [customMemoryHex, setCustomMemoryHex] = useState<string>("#c8a96e");
  const chosenMemoryColor = form.memoryColor === "custom" ? customMemoryHex : form.memoryColor;

  const [friends, setFriends] = useState<DirectusUser[]>([]);
  const [cloudStatus, setCloudStatus] = useState<CloudinaryStatus | null>(null);

  useEffect(() => {
    fetchFriendsData()
      .then((res) => setFriends(res.friends))
      .catch(() => {});
    getCloudinaryStatus()
      .then((res) => setCloudStatus(res))
      .catch(() => {});
  }, []);

  function toggleFriendShare(friendId: string) {
    setForm((prev) => ({
      ...prev,
      sharedWith: prev.sharedWith.includes(friendId)
        ? prev.sharedWith.filter((id) => id !== friendId)
        : [...prev.sharedWith, friendId],
    }));
  }

  const update = useCallback(<K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  }, []);

  // ── Cover image selection → opens crop modal ──────────────────────────────

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (rawPreview) URL.revokeObjectURL(rawPreview);
    setRawPreview(URL.createObjectURL(file));

    // Reset file input so same file can be re-selected
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function handleCropDone(blob: Blob) {
    if (form.coverPreview) URL.revokeObjectURL(form.coverPreview);

    const preview = URL.createObjectURL(blob);
    setForm((prev) => ({ ...prev, croppedBlob: blob, coverPreview: preview }));

    if (rawPreview) URL.revokeObjectURL(rawPreview);
    setRawPreview(null);
  }

  function handleCropCancel() {
    if (rawPreview) URL.revokeObjectURL(rawPreview);
    setRawPreview(null);
  }

  function removeCover() {
    if (form.coverPreview) URL.revokeObjectURL(form.coverPreview);
    setForm((prev) => ({ ...prev, croppedBlob: null, coverPreview: "" }));
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  // ── Submit ────────────────────────────────────────────────────────────────

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!form.title.trim()) return;

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      // 1. Upload cropped image (if provided)
      let coverImageId: string | null = null;
      if (form.croppedBlob) {
        const fd = new FormData();
        fd.append("file", form.croppedBlob, "cover.jpg");
        const uploaded = await directus.request(uploadFiles(fd));
        const fileObj = Array.isArray(uploaded) ? uploaded[0] : uploaded;
        coverImageId = (fileObj as { id: string }).id ?? null;
      }

      // 2. Build location geometry
      const locationGeo = form.location
        ? latLngToGeoPoint(form.location.lat, form.location.lng)
        : null;

      // 3. Create memory record
      const created = await directus.request(
        createItem("memories", {
          title: form.title.trim(),
          description: form.description.trim() || null,
          date: new Date(form.date).toISOString(),
          category: form.category,
          memory_color: chosenMemoryColor,
          location: locationGeo,
          location_name: form.locationName.trim() || null,
          cover_image: coverImageId,
          visibility: form.visibility,
          shared_with: form.visibility === "selected_friends" ? form.sharedWith : [],
          status: "published",
        } as Record<string, unknown>)
      );

      // 4. Navigate to the new memory's thread page
      playSuccess();
      router.push(`/memory/${(created as { id: string }).id}`);
    } catch (err: unknown) {
      console.error(err);
      const msg =
        (err as { errors?: { message: string }[] })?.errors?.[0]?.message ??
        "Something went wrong. Is Directus running?";
      setSubmitError(msg);
      setIsSubmitting(false);
      return;
    } finally {
      setIsSubmitting(false);
    }
  }

  const canSubmit = form.title.trim().length > 0 && !isSubmitting;

  return (
    <>
      {rawPreview && (
        <ImageCropModal
          src={rawPreview}
          aspect={4 / 3}
          onDone={handleCropDone}
          onCancel={handleCropCancel}
        />
      )}

      <form
        onSubmit={handleSubmit}
        id="create-memory-form"
        className="space-y-8 sm:space-y-10"
        aria-label="Create a new memory"
        noValidate
      >
        {/* ── Section: Title + Date + Category ──────────────────────────────── */}
        <Section title="The Memory" icon="✦">
          <div>
            <label
              htmlFor="memory-title"
              className="block text-sm mb-2"
              style={{ color: "#c0b0a2", fontFamily: "var(--font-inter), sans-serif" }}
            >
              Title <span style={{ color: "#d96b52" }}>*</span>
            </label>
            <input
              id="memory-title"
              type="text"
              required
              maxLength={120}
              placeholder="e.g. That midnight drive to the beach"
              value={form.title}
              onChange={(e) => update("title", e.target.value)}
              className="w-full rounded-xl px-4 py-3.5 text-lg sm:text-xl outline-none transition-all duration-200"
              style={{
                ...inputStyle,
                fontFamily: "var(--font-playfair), serif",
              }}
              {...inputFocusHandlers}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
            <div>
              <label
                htmlFor="memory-date"
                className="block text-sm mb-2"
                style={{ color: "#c0b0a2", fontFamily: "var(--font-inter), sans-serif" }}
              >
                Date
              </label>
              <input
                id="memory-date"
                type="date"
                value={form.date}
                max={new Date().toISOString().split("T")[0]}
                onChange={(e) => update("date", e.target.value)}
                className="w-full rounded-xl px-4 min-h-[46px] text-base sm:text-sm outline-none transition-all duration-200"
                style={{ ...inputStyle, colorScheme: "dark" }}
                {...inputFocusHandlers}
              />
            </div>

            <div>
              <p
                className="block text-sm mb-2"
                style={{ color: "#c0b0a2", fontFamily: "var(--font-inter), sans-serif" }}
                id="category-label"
              >
                Category
              </p>
              <div className="flex flex-wrap gap-2" role="group" aria-labelledby="category-label">
                {CATEGORIES.map(({ value, label, icon, color }) => (
                  <button
                    key={value}
                    type="button"
                    id={`category-${value}`}
                    aria-pressed={form.category === value}
                    onClick={() => update("category", value)}
                    className="flex items-center gap-1.5 px-3.5 min-h-[40px] rounded-xl text-xs sm:text-sm font-medium transition-all duration-150 active:scale-95"
                    style={{
                      fontFamily: "var(--font-inter), sans-serif",
                      background:
                        form.category === value ? "linear-gradient(135deg, #c8a96e, #dba462)" : color,
                      color: form.category === value ? "#1a1410" : "#ddd3cb",
                      border:
                        form.category === value
                          ? "1px solid transparent"
                          : "1px solid rgba(200,169,110,0.18)",
                      fontWeight: form.category === value ? 600 : 400,
                    }}
                  >
                    <span aria-hidden="true">{icon}</span>
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </Section>

        {/* ── Section: Memory Card Theme ─────────────────────────────────────── */}
        <Section title="Card Theme" icon="🎨">
          <p
            className="text-xs mb-3"
            style={{ color: "#9c8878", fontFamily: "var(--font-inter), sans-serif" }}
          >
            Choose the color of this memory’s card/cover.
          </p>

          <div className="flex flex-wrap gap-2" role="group" aria-label="Choose memory card theme">
            {MEMORY_COLORS.map((c) => (
              <button
                key={c.value}
                type="button"
                onClick={() => update("memoryColor", c.value)}
                aria-pressed={form.memoryColor === c.value}
                className="px-3.5 min-h-[40px] rounded-xl text-xs font-medium transition-all duration-150 active:scale-95"
                style={{
                  background: c.chip,
                  border:
                    form.memoryColor === c.value
                      ? "1px solid rgba(200,169,110,0.45)"
                      : "1px solid rgba(200,169,110,0.14)",
                  color: form.memoryColor === c.value ? "#f0ebe6" : c.text,
                  fontFamily: "var(--font-inter), sans-serif",
                }}
              >
                {c.label}
              </button>
            ))}
          </div>

          {form.memoryColor === "custom" && (
            <div className="mt-3">
              <input
                type="text"
                inputMode="text"
                value={customMemoryHex}
                onChange={(e) => setCustomMemoryHex(e.target.value)}
                placeholder="#RRGGBB"
                className="w-full rounded-xl px-4 py-3 text-base sm:text-sm outline-none"
                style={{
                  background: "rgba(26,20,16,0.55)",
                  border: "1px solid rgba(200,169,110,0.18)",
                  color: "#f0ebe6",
                  fontFamily: "var(--font-inter), sans-serif",
                }}
                aria-label="Custom memory card color hex"
              />
            </div>
          )}
        </Section>

        {/* ── Section: Cover Photo ────────────────────────────────────────────── */}
        <Section title="Cover Photo" icon="🖼️">
          <input
            ref={fileInputRef}
            id="cover-image-input"
            type="file"
            accept="image/*"
            className="sr-only"
            aria-label="Upload cover photo"
            onChange={handleFileChange}
          />

          {form.coverPreview ? (
            <div className="space-y-3">
              <div className="relative rounded-2xl overflow-hidden" style={{ maxHeight: 320 }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={form.coverPreview}
                  alt="Cover preview"
                  className="w-full object-cover animate-develop"
                  style={{ maxHeight: 320 }}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[44px] px-4 rounded-xl text-sm font-medium"
                  style={{
                    background: "rgba(200,169,110,0.18)",
                    border: "1px solid rgba(200,169,110,0.3)",
                    color: "#c8a96e",
                    fontFamily: "var(--font-inter), sans-serif",
                  }}
                >
                  Change Photo
                </button>
                <button
                  type="button"
                  onClick={removeCover}
                  className="min-h-[44px] px-4 rounded-xl text-sm font-medium"
                  style={{
                    background: "rgba(192,77,51,0.16)",
                    border: "1px solid rgba(192,77,51,0.3)",
                    color: "#e8917a",
                    fontFamily: "var(--font-inter), sans-serif",
                  }}
                >
                  Remove
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              id="upload-cover-btn"
              className="w-full rounded-2xl py-10 sm:py-14 px-4 flex flex-col items-center gap-3 transition-all duration-200 active:scale-[0.99]"
              style={{
                background: "rgba(45,36,25,0.4)",
                border: "2px dashed rgba(200,169,110,0.22)",
              }}
            >
              <span className="text-4xl" aria-hidden="true">
                📷
              </span>
              <div className="text-center">
                <p
                  className="text-sm font-medium"
                  style={{ color: "#f0ebe6", fontFamily: "var(--font-inter), sans-serif" }}
                >
                  Tap to choose a photo
                </p>
                <p
                  className="text-xs mt-1"
                  style={{ color: "#9c8878", fontFamily: "var(--font-inter), sans-serif" }}
                >
                  JPG, PNG, WEBP — max 20MB
                </p>
              </div>
            </button>
          )}
          <p
            className="text-xs mt-3 leading-relaxed"
            style={{ color: "#9c8878", fontFamily: "var(--font-inter), sans-serif" }}
          >
            {cloudStatus?.configured ? (
              <>
                ☁️ Uploads straight to your Cloudinary cloud (
                <span style={{ color: "#c8a96e" }}>{cloudStatus.cloudName}</span>).
              </>
            ) : (
              <>
                ☁️ Using temporary session storage.{" "}
                <Link href="/settings" className="underline" style={{ color: "#c8a96e" }}>
                  Connect your Cloudinary account
                </Link>{" "}
                to store photos in your own cloud.
              </>
            )}
          </p>
        </Section>

        {/* ── Section: Who Can See This ──────────────────────────────────────── */}
        <Section title="Who Can See This" icon="🔐">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mb-4">
            {[
              { value: "selected_friends" as const, label: "Selected Friends", icon: "👥" },
              { value: "all_friends" as const, label: "All Friends", icon: "🌍" },
              { value: "private" as const, label: "Only Me", icon: "🔒" },
            ].map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => update("visibility", opt.value)}
                aria-pressed={form.visibility === opt.value}
                className="flex items-center justify-center gap-2 px-4 min-h-[46px] rounded-xl text-sm font-medium transition-all active:scale-[0.98]"
                style={{
                  background:
                    form.visibility === opt.value
                      ? "linear-gradient(135deg, #c8a96e, #dba462)"
                      : "rgba(45,36,25,0.55)",
                  color: form.visibility === opt.value ? "#1a1410" : "#ddd3cb",
                  border:
                    form.visibility === opt.value
                      ? "1px solid transparent"
                      : "1px solid rgba(200,169,110,0.18)",
                  fontFamily: "var(--font-inter), sans-serif",
                  fontWeight: form.visibility === opt.value ? 600 : 400,
                }}
              >
                <span aria-hidden="true">{opt.icon}</span>
                {opt.label}
              </button>
            ))}
          </div>

          {form.visibility === "selected_friends" && (
            <div
              className="rounded-2xl p-4"
              style={{
                background: "rgba(26,20,16,0.45)",
                border: "1px solid rgba(200,169,110,0.14)",
              }}
            >
              <p
                className="text-xs mb-3"
                style={{ color: "#c0b0a2", fontFamily: "var(--font-inter), sans-serif" }}
              >
                Pick which friends have access to this post &amp; its photos ({form.sharedWith.length}{" "}
                selected):
              </p>
              {friends.length === 0 ? (
                <p className="text-xs" style={{ color: "#9c8878" }}>
                  No friends connected yet.{" "}
                  <Link href="/friends" className="underline" style={{ color: "#c8a96e" }}>
                    Add friends
                  </Link>
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {friends.map((friend) => {
                    const selected = form.sharedWith.includes(friend.id);
                    const name =
                      [friend.first_name, friend.last_name].filter(Boolean).join(" ") ||
                      friend.email;
                    return (
                      <button
                        key={friend.id}
                        type="button"
                        onClick={() => toggleFriendShare(friend.id)}
                        aria-pressed={selected}
                        className="px-3.5 min-h-[42px] rounded-xl text-xs sm:text-sm transition-all active:scale-95"
                        style={{
                          background: selected
                            ? "rgba(85,122,77,0.3)"
                            : "rgba(45,36,25,0.65)",
                          border: selected
                            ? "1px solid rgba(115,158,105,0.6)"
                            : "1px solid rgba(200,169,110,0.16)",
                          color: selected ? "#dde8d9" : "#c0b0a2",
                          fontFamily: "var(--font-inter), sans-serif",
                        }}
                      >
                        {selected ? "✓ " : "+ "}
                        {name}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </Section>

        {/* ── Section: Location ───────────────────────────────────────────────── */}
        <Section title="Where" icon="📍">
          <div className="mb-4">
            <label
              htmlFor="location-name"
              className="block text-sm mb-2"
              style={{ color: "#c0b0a2", fontFamily: "var(--font-inter), sans-serif" }}
            >
              Place name
            </label>
            <input
              id="location-name"
              type="text"
              maxLength={100}
              placeholder="e.g. Turtle Lake, Wayanad"
              value={form.locationName}
              onChange={(e) => update("locationName", e.target.value)}
              className="w-full rounded-xl px-4 py-3 text-base sm:text-sm outline-none transition-all duration-200"
              style={inputStyle}
              {...inputFocusHandlers}
            />
          </div>
          <MiniMapPicker value={form.location} onChange={(loc) => update("location", loc)} />
        </Section>

        {/* ── Section: Journal Entry ──────────────────────────────────────────── */}
        <Section title="Journal Entry" icon="📖">
          <textarea
            id="memory-description"
            rows={6}
            placeholder="Write about this memory… what happened, how it felt, why it matters."
            value={form.description}
            onChange={(e) => update("description", e.target.value)}
            className="w-full rounded-xl px-4 py-3.5 text-base leading-relaxed outline-none resize-y transition-all duration-200"
            style={{
              ...inputStyle,
              fontFamily: "var(--font-playfair), serif",
              minHeight: 150,
            }}
            {...inputFocusHandlers}
          />
          <p
            className="text-xs mt-2 text-right"
            style={{ color: "#7a6650", fontFamily: "var(--font-inter), sans-serif" }}
          >
            {form.description.length} characters
          </p>
        </Section>

        {/* ── Error ───────────────────────────────────────────────────────────── */}
        <AnimatePresence>
          {submitError && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="px-4 py-3.5 rounded-xl text-sm"
              style={{
                background: "rgba(192,77,51,0.1)",
                border: "1px solid rgba(192,77,51,0.25)",
                color: "#e8917a",
                fontFamily: "var(--font-inter), sans-serif",
              }}
              role="alert"
              aria-live="polite"
            >
              {submitError}
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Submit ──────────────────────────────────────────────────────────── */}
        <div className="pt-2">
          <button
            type="submit"
            id="create-memory-submit"
            disabled={!canSubmit}
            className="w-full min-h-[52px] rounded-xl font-semibold text-base transition-all duration-150 active:scale-[0.98]"
            style={{
              background: canSubmit ? "linear-gradient(135deg, #c8a96e, #dba462)" : "rgba(200,169,110,0.25)",
              color: canSubmit ? "#1a1410" : "#5c4d37",
              fontFamily: "var(--font-inter), sans-serif",
              cursor: canSubmit ? "pointer" : "not-allowed",
              boxShadow: canSubmit ? "0 4px 20px rgba(200,169,110,0.2)" : "none",
            }}
          >
            {isSubmitting ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="animate-spin w-5 h-5" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                </svg>
                Preserving memory…
              </span>
            ) : (
              "Save Memory 📷"
            )}
          </button>
        </div>
      </form>
    </>
  );
}

// ─── Section wrapper ──────────────────────────────────────────────────────────

function Section({
  title,
  icon,
  children,
}: {
  title: string;
  icon: string;
  children: React.ReactNode;
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <div
        className="flex items-center gap-2 mb-5"
        style={{ borderBottom: "1px solid rgba(200,169,110,0.1)", paddingBottom: "12px" }}
      >
        <span className="text-lg" aria-hidden="true">
          {icon}
        </span>
        <h2
          style={{
            fontFamily: "var(--font-playfair), serif",
            color: "#c0b0a2",
            fontSize: "1rem",
            fontWeight: 600,
          }}
        >
          {title}
        </h2>
      </div>
      {children}
    </motion.section>
  );
}

