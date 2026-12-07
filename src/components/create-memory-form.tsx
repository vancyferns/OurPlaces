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
import {
  BookOpen,
  Camera,
  Check,
  Cloud,
  Film,
  Globe,
  Lock,
  MapPin,
  Palette,
  Plus,
  ShieldCheck,
  Sparkles,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { MiniMapPicker } from "@/components/mini-map-picker";
import { ImageCropModal } from "@/components/image-crop-modal";
import { CategoryIcon } from "@/components/keepsly-logo";
import { useSound } from "@/contexts/sound-context";

type Category = "school" | "travel" | "birthday" | "university" | "everyday";

type FormState = {
  title: string;
  description: string;
  date: string;
  category: Category;
  location: { lat: number; lng: number } | null;
  locationName: string;
  memoryColor: string;
  visibility: VisibilityMode;
  collaborators: string[];
  viewers: string[];
  allowDownloads: boolean;
  allowReshare: boolean;
  croppedBlob: Blob | null;
  coverPreview: string;
};

const CATEGORIES: { value: Category; label: string; color: string }[] = [
  { value: "travel", label: "Travel", color: "rgba(45,149,150,0.18)" },
  { value: "everyday", label: "Everyday", color: "rgba(242,169,59,0.16)" },
  { value: "birthday", label: "Birthday", color: "rgba(232,93,63,0.18)" },
  { value: "school", label: "School", color: "rgba(110,159,102,0.18)" },
  { value: "university", label: "University", color: "rgba(154,123,184,0.18)" },
];

const MEMORY_COLORS: { value: string; label: string; chip: string; text: string }[] = [
  { value: "sand", label: "Marigold", chip: "rgba(242,169,59,0.22)", text: "#F2A93B" },
  { value: "mint", label: "Sage", chip: "rgba(110,159,102,0.22)", text: "#B4D8AE" },
  { value: "rose", label: "Coral", chip: "rgba(232,93,63,0.22)", text: "#F39C87" },
  { value: "sky", label: "Teal", chip: "rgba(45,149,150,0.22)", text: "#85D3D4" },
  { value: "lilac", label: "Iris", chip: "rgba(154,123,184,0.22)", text: "#D5BDF0" },
  { value: "graphite", label: "Walnut", chip: "rgba(133,114,99,0.2)", text: "#B3A293" },
  { value: "custom", label: "Custom", chip: "rgba(34,25,19,0.7)", text: "#B3A293" },
];

const INITIAL_STATE: FormState = {
  title: "",
  description: "",
  date: new Date().toISOString().split("T")[0],
  category: "travel",
  location: null,
  locationName: "",
  memoryColor: "sand",
  visibility: "selected_friends",
  collaborators: [],
  viewers: [],
  allowDownloads: false,
  allowReshare: false,
  croppedBlob: null,
  coverPreview: "",
};

const inputStyle: React.CSSProperties = {
  background: "rgba(19,14,11,0.75)",
  border: "1px solid rgba(242,169,59,0.2)",
  color: "#F7F1E8",
};

const inputFocusHandlers = {
  onFocus: (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    e.currentTarget.style.borderColor = "#F2A93B";
    e.currentTarget.style.boxShadow = "0 0 0 3px rgba(242,169,59,0.14)";
  },
  onBlur: (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    e.currentTarget.style.borderColor = "rgba(242,169,59,0.2)";
    e.currentTarget.style.boxShadow = "none";
  },
};

export function CreateMemoryForm() {
  const router = useRouter();
  const { playSuccess } = useSound();

  const [form, setForm] = useState<FormState>(INITIAL_STATE);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const rollInputRef = useRef<HTMLInputElement>(null);
  const [rawPreview, setRawPreview] = useState<string | null>(null);
  const [rollFiles, setRollFiles] = useState<File[]>([]);
  const [rollPreviews, setRollPreviews] = useState<string[]>([]);

  const [customMemoryHex, setCustomMemoryHex] = useState<string>("#F2A93B");
  const chosenMemoryColor = form.memoryColor === "custom" ? customMemoryHex : form.memoryColor;

  const [friends, setFriends] = useState<DirectusUser[]>([]);
  const [cloudStatus, setCloudStatus] = useState<CloudinaryStatus | null>(null);

  useEffect(() => {
    let active = true;
    fetchFriendsData()
      .then((res) => {
        if (active) setFriends(res.friends);
      })
      .catch(() => {});
    getCloudinaryStatus()
      .then((res) => {
        if (active) setCloudStatus(res);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  function toggleCollaborator(friendId: string) {
    setForm((prev) => {
      const exists = prev.collaborators.includes(friendId);
      return {
        ...prev,
        collaborators: exists
          ? prev.collaborators.filter((id) => id !== friendId)
          : [...prev.collaborators, friendId],
        viewers: prev.viewers.filter((id) => id !== friendId),
      };
    });
  }

  function toggleViewer(friendId: string) {
    setForm((prev) => {
      const exists = prev.viewers.includes(friendId);
      return {
        ...prev,
        viewers: exists ? prev.viewers.filter((id) => id !== friendId) : [...prev.viewers, friendId],
        collaborators: prev.collaborators.filter((id) => id !== friendId),
      };
    });
  }

  const update = useCallback(<K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  }, []);

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (rawPreview) URL.revokeObjectURL(rawPreview);
    setRawPreview(URL.createObjectURL(file));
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

  function handleRollChange(e: ChangeEvent<HTMLInputElement>) {
    const incoming = Array.from(e.target.files ?? []).slice(0, 12);
    if (incoming.length === 0) return;
    rollPreviews.forEach(URL.revokeObjectURL);
    setRollFiles(incoming);
    setRollPreviews(incoming.map((f) => URL.createObjectURL(f)));
    if (rollInputRef.current) rollInputRef.current.value = "";
  }

  function removeRollFile(idx: number) {
    URL.revokeObjectURL(rollPreviews[idx]);
    setRollFiles((prev) => prev.filter((_, i) => i !== idx));
    setRollPreviews((prev) => prev.filter((_, i) => i !== idx));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!form.title.trim()) return;

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      let coverImageId: string | null = null;
      if (form.croppedBlob) {
        const fd = new FormData();
        fd.append("file", form.croppedBlob, "cover.jpg");
        const uploaded = await directus.request(uploadFiles(fd));
        const fileObj = Array.isArray(uploaded) ? uploaded[0] : uploaded;
        coverImageId = (fileObj as { id: string }).id ?? null;
      }

      let initialPhotoIds: string[] = [];
      if (rollFiles.length > 0) {
        const fd = new FormData();
        rollFiles.forEach((f) => fd.append("file", f, f.name));
        const uploaded = await directus.request(uploadFiles(fd));
        const arr = Array.isArray(uploaded) ? uploaded : [uploaded];
        initialPhotoIds = arr
          .map((item) => (item as { id?: string })?.id)
          .filter((id): id is string => Boolean(id));
      }

      const locationGeo = form.location
        ? latLngToGeoPoint(form.location.lat, form.location.lng)
        : null;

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
          initial_photos: initialPhotoIds,
          visibility: form.visibility,
          collaborators: form.visibility === "private" ? [] : form.collaborators,
          viewers: form.visibility === "selected_friends" ? form.viewers : [],
          shared_with:
            form.visibility === "selected_friends"
              ? Array.from(new Set([...form.collaborators, ...form.viewers]))
              : [],
          allow_downloads: form.allowDownloads,
          allow_reshare: form.allowReshare,
          status: "published",
        } as Record<string, unknown>)
      );

      playSuccess();
      router.push(`/memory/${(created as { id: string }).id}`);
    } catch (err: unknown) {
      const msg =
        (err as { errors?: { message: string }[] })?.errors?.[0]?.message ??
        "Something went wrong creating your gallery.";
      setSubmitError(msg);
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
        aria-label="Create a new collaborative gallery"
        noValidate
      >
        {/* Title + Date + Category */}
        <Section title="Gallery Details" Icon={Sparkles}>
          <div>
            <label htmlFor="memory-title" className="block text-sm mb-2 text-[#B3A293]">
              Gallery Title <span className="text-[#E85D3F]">*</span>
            </label>
            <input
              id="memory-title"
              type="text"
              required
              maxLength={120}
              placeholder="e.g. Goa Road Trip with Arjun & Zara"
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
              <label htmlFor="memory-date" className="block text-sm mb-2 text-[#B3A293]">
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
              <p className="block text-sm mb-2 text-[#B3A293]" id="category-label">
                Category
              </p>
              <div className="flex flex-wrap gap-2" role="group" aria-labelledby="category-label">
                {CATEGORIES.map(({ value, label, color }) => (
                  <button
                    key={value}
                    type="button"
                    id={`category-${value}`}
                    aria-pressed={form.category === value}
                    onClick={() => update("category", value)}
                    className="flex items-center gap-1.5 px-3.5 min-h-[44px] rounded-xl text-xs sm:text-sm font-medium transition-all duration-150 active:scale-95"
                    style={{
                      background:
                        form.category === value
                          ? "linear-gradient(135deg, #F2A93B, #E85D3F)"
                          : color,
                      color: form.category === value ? "#130E0B" : "#F7F1E8",
                      border:
                        form.category === value
                          ? "1px solid transparent"
                          : "1px solid rgba(242,169,59,0.2)",
                      fontWeight: form.category === value ? 600 : 400,
                    }}
                  >
                    <CategoryIcon category={value} className="w-3.5 h-3.5" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </Section>

        {/* Retro Trim Color */}
        <Section title="Film Trim Color" Icon={Palette}>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Choose gallery accent color">
            {MEMORY_COLORS.map((c) => (
              <button
                key={c.value}
                type="button"
                onClick={() => update("memoryColor", c.value)}
                aria-pressed={form.memoryColor === c.value}
                className="px-3.5 min-h-[44px] rounded-xl text-xs font-medium transition-all duration-150 active:scale-95"
                style={{
                  background: c.chip,
                  border:
                    form.memoryColor === c.value
                      ? "1px solid rgba(242,169,59,0.65)"
                      : "1px solid rgba(242,169,59,0.16)",
                  color: form.memoryColor === c.value ? "#F7F1E8" : c.text,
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
                style={inputStyle}
                aria-label="Custom accent hex color"
              />
            </div>
          )}
        </Section>

        {/* Cover + Initial Film Roll */}
        <Section title="Cover & Initial Film Roll" Icon={Film}>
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
            <div className="space-y-3 mb-5">
              <div className="relative rounded-2xl overflow-hidden bg-[#1A130F]" style={{ maxHeight: 300 }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={form.coverPreview}
                  alt="Cover preview"
                  className="w-full object-cover"
                  style={{ maxHeight: 300 }}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[44px] px-4 rounded-xl text-sm font-medium bg-[#F2A93B]/15 border border-[#F2A93B]/30 text-[#F2A93B]"
                >
                  Change Cover
                </button>
                <button
                  type="button"
                  onClick={removeCover}
                  className="min-h-[44px] px-4 rounded-xl text-sm font-medium bg-[#E85D3F]/15 border border-[#E85D3F]/30 text-[#F39C87]"
                >
                  Remove Cover
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              id="upload-cover-btn"
              className="w-full rounded-2xl py-9 px-4 flex flex-col items-center gap-2.5 bg-[#221913]/65 border-2 border-dashed border-[#F2A93B]/25 hover:border-[#F2A93B]/50 transition-colors mb-5"
            >
              <div className="w-11 h-11 rounded-xl bg-[#F2A93B]/15 border border-[#F2A93B]/25 flex items-center justify-center text-[#F2A93B]">
                <Camera className="w-5 h-5" aria-hidden="true" />
              </div>
              <span className="text-sm font-medium text-[#F7F1E8]">Choose Gallery Cover Photo</span>
              <span className="text-xs text-[#857263]">Cropped to 4:3 for the masonry card</span>
            </button>
          )}

          {/* Multi-photo initial roll */}
          <div className="rounded-2xl p-4 bg-[#221913]/70 border border-[#F2A93B]/15 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <p className="text-sm font-medium text-[#F7F1E8]">
                  Additional Photos &amp; Clips (Optional)
                </p>
                <p className="text-xs text-[#857263]">
                  Drop your first batch now — collaborators can add theirs after creating.
                </p>
              </div>
              <input
                ref={rollInputRef}
                type="file"
                accept="image/*,video/*"
                multiple
                className="sr-only"
                onChange={handleRollChange}
                aria-label="Choose additional photos or videos"
              />
              <button
                type="button"
                onClick={() => rollInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-1.5 px-4 min-h-[44px] rounded-xl text-xs font-semibold bg-[#2D9596]/20 border border-[#2D9596]/45 text-[#85D3D4] whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Select Batch ({rollFiles.length})</span>
              </button>
            </div>

            {rollPreviews.length > 0 && (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 pt-1">
                {rollPreviews.map((url, idx) => (
                  <div key={url} className="relative aspect-square rounded-xl overflow-hidden bg-[#130E0B]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={url} alt={`Roll ${idx + 1}`} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removeRollFile(idx)}
                      aria-label={`Remove frame ${idx + 1}`}
                      className="absolute top-1 right-1 w-8 h-8 rounded-full bg-[#130E0B]/85 text-[#F7F1E8] flex items-center justify-center"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <p className="flex items-start gap-2 text-xs text-[#B3A293] leading-relaxed">
              <Cloud className="w-4 h-4 text-[#F2A93B] shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                {cloudStatus?.configured ? (
                  <>
                    Uploading straight to your Cloudinary account (
                    <span className="text-[#F2A93B]">{cloudStatus.cloudName}</span>).
                  </>
                ) : (
                  <>
                    Using temporary session storage.{" "}
                    <Link href="/settings" className="underline text-[#F2A93B]">
                      Connect your Cloudinary account
                    </Link>{" "}
                    so your photos stay in your personal cloud.
                  </>
                )}
              </span>
            </p>
          </div>
        </Section>

        {/* Roles: Collaborators vs Viewers */}
        <Section title="Circle Access: Collaborators & Viewers" Icon={Users}>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mb-4">
            {[
              { value: "selected_friends" as const, label: "Selected Circle", Icon: Users },
              { value: "all_friends" as const, label: "All Friends", Icon: Globe },
              { value: "private" as const, label: "Only Me", Icon: Lock },
            ].map(({ value, label, Icon }) => (
              <button
                key={value}
                type="button"
                onClick={() => update("visibility", value)}
                aria-pressed={form.visibility === value}
                className="flex items-center justify-center gap-2 px-4 min-h-[46px] rounded-xl text-sm font-medium transition-all active:scale-[0.98]"
                style={{
                  background:
                    form.visibility === value
                      ? "linear-gradient(135deg, #F2A93B, #E85D3F)"
                      : "rgba(34,25,19,0.85)",
                  color: form.visibility === value ? "#130E0B" : "#F7F1E8",
                  border:
                    form.visibility === value
                      ? "1px solid transparent"
                      : "1px solid rgba(242,169,59,0.2)",
                  fontWeight: form.visibility === value ? 600 : 400,
                }}
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          {form.visibility !== "private" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-2xl p-4 bg-[#221913]/80 border border-[#F2A93B]/20">
                <p className="text-xs font-semibold text-[#F2A93B] mb-1">
                  Collaborators ({form.collaborators.length})
                </p>
                <p className="text-[11px] text-[#857263] mb-3">
                  Friends on this trip who can upload their own photos from their cloud.
                </p>
                {friends.length === 0 ? (
                  <p className="text-xs text-[#857263]">
                    No friends yet.{" "}
                    <Link href="/friends" className="underline text-[#F2A93B]">
                      Add friends
                    </Link>
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {friends.map((friend) => {
                      const selected = form.collaborators.includes(friend.id);
                      const name =
                        [friend.first_name, friend.last_name].filter(Boolean).join(" ") ||
                        friend.email;
                      return (
                        <button
                          key={friend.id}
                          type="button"
                          onClick={() => toggleCollaborator(friend.id)}
                          aria-pressed={selected}
                          className="inline-flex items-center gap-1.5 px-3.5 min-h-[42px] rounded-xl text-xs transition-all active:scale-95"
                          style={{
                            background: selected ? "rgba(242,169,59,0.22)" : "#130E0B",
                            border: selected
                              ? "1px solid rgba(242,169,59,0.65)"
                              : "1px solid rgba(242,169,59,0.16)",
                            color: selected ? "#F7F1E8" : "#B3A293",
                          }}
                        >
                          {selected ? (
                            <Check className="w-3.5 h-3.5 text-[#F2A93B]" aria-hidden="true" />
                          ) : (
                            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                          <span>{name}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {form.visibility === "selected_friends" && (
                <div className="rounded-2xl p-4 bg-[#221913]/80 border border-[#2D9596]/25">
                  <p className="text-xs font-semibold text-[#85D3D4] mb-1">
                    Trusted Viewers ({form.viewers.length})
                  </p>
                  <p className="text-[11px] text-[#857263] mb-3">
                    Close friends who can browse, like &amp; comment, without uploading.
                  </p>
                  {friends.length === 0 ? (
                    <p className="text-xs text-[#857263]">Add friends in your Circle first.</p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {friends.map((friend) => {
                        const selected = form.viewers.includes(friend.id);
                        const name =
                          [friend.first_name, friend.last_name].filter(Boolean).join(" ") ||
                          friend.email;
                        return (
                          <button
                            key={friend.id}
                            type="button"
                            onClick={() => toggleViewer(friend.id)}
                            aria-pressed={selected}
                            className="inline-flex items-center gap-1.5 px-3.5 min-h-[42px] rounded-xl text-xs transition-all active:scale-95"
                            style={{
                              background: selected ? "rgba(45,149,150,0.25)" : "#130E0B",
                              border: selected
                                ? "1px solid rgba(45,149,150,0.65)"
                                : "1px solid rgba(242,169,59,0.16)",
                              color: selected ? "#F7F1E8" : "#B3A293",
                            }}
                          >
                            {selected ? (
                              <Check className="w-3.5 h-3.5 text-[#85D3D4]" aria-hidden="true" />
                            ) : (
                              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                            <span>{name}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </Section>

        {/* Gallery-Wide Privacy Controls */}
        <Section title="Privacy Controls" Icon={ShieldCheck}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <button
              type="button"
              role="switch"
              aria-checked={form.allowDownloads}
              onClick={() => update("allowDownloads", !form.allowDownloads)}
              className="flex items-center justify-between gap-3 p-4 rounded-2xl bg-[#221913]/85 border border-[#F2A93B]/18 text-left transition-colors"
            >
              <div>
                <p className="text-sm font-medium text-[#F7F1E8]">
                  Allow Downloads
                </p>
                <p className="text-xs text-[#857263] mt-0.5">
                  Let collaborators and viewers save original files from the darkroom viewer.
                </p>
              </div>
              <span
                className="px-2.5 py-1 rounded-lg text-xs font-mono shrink-0"
                style={{
                  background: form.allowDownloads
                    ? "rgba(110,159,102,0.22)"
                    : "rgba(232,93,63,0.18)",
                  color: form.allowDownloads ? "#B4D8AE" : "#F39C87",
                }}
              >
                {form.allowDownloads ? "ALLOWED" : "LOCKED"}
              </span>
            </button>

            <button
              type="button"
              role="switch"
              aria-checked={form.allowReshare}
              onClick={() => update("allowReshare", !form.allowReshare)}
              className="flex items-center justify-between gap-3 p-4 rounded-2xl bg-[#221913]/85 border border-[#F2A93B]/18 text-left transition-colors"
            >
              <div>
                <p className="text-sm font-medium text-[#F7F1E8]">
                  Allow Resharing
                </p>
                <p className="text-xs text-[#857263] mt-0.5">
                  Let members copy or reshare a link to this gallery.
                </p>
              </div>
              <span
                className="px-2.5 py-1 rounded-lg text-xs font-mono shrink-0"
                style={{
                  background: form.allowReshare
                    ? "rgba(45,149,150,0.22)"
                    : "rgba(232,93,63,0.18)",
                  color: form.allowReshare ? "#85D3D4" : "#F39C87",
                }}
              >
                {form.allowReshare ? "ALLOWED" : "LOCKED"}
              </span>
            </button>
          </div>
        </Section>

        {/* Location */}
        <Section title="Where" Icon={MapPin}>
          <div className="mb-4">
            <label htmlFor="location-name" className="block text-sm mb-2 text-[#B3A293]">
              Place name
            </label>
            <input
              id="location-name"
              type="text"
              maxLength={100}
              placeholder="e.g. Anjuna Cliff, Goa"
              value={form.locationName}
              onChange={(e) => update("locationName", e.target.value)}
              className="w-full rounded-xl px-4 py-3 text-base sm:text-sm outline-none transition-all duration-200"
              style={inputStyle}
              {...inputFocusHandlers}
            />
          </div>
          <MiniMapPicker value={form.location} onChange={(loc) => update("location", loc)} />
        </Section>

        {/* Journal Story */}
        <Section title="Trip Story" Icon={BookOpen}>
          <textarea
            id="memory-description"
            rows={5}
            placeholder="Write the story behind this gallery…"
            value={form.description}
            onChange={(e) => update("description", e.target.value)}
            className="w-full rounded-xl px-4 py-3.5 text-base leading-relaxed outline-none resize-y transition-all duration-200"
            style={{
              ...inputStyle,
              fontFamily: "var(--font-playfair), serif",
              minHeight: 136,
            }}
            {...inputFocusHandlers}
          />
          <p className="text-xs mt-2 text-right text-[#857263] font-mono tabular-nums">
            {form.description.length} characters
          </p>
        </Section>

        <AnimatePresence>
          {submitError && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="px-4 py-3.5 rounded-xl text-sm bg-[#E85D3F]/15 border border-[#E85D3F]/35 text-[#F39C87]"
              role="alert"
              aria-live="polite"
            >
              {submitError}
            </motion.div>
          )}
        </AnimatePresence>

        <div className="pt-2">
          <button
            type="submit"
            id="create-memory-submit"
            disabled={!canSubmit}
            className="w-full min-h-[52px] rounded-xl font-semibold text-base inline-flex items-center justify-center gap-2 transition-all duration-150 active:scale-[0.98]"
            style={{
              background: canSubmit
                ? "linear-gradient(135deg, #F2A93B, #E85D3F)"
                : "rgba(242,169,59,0.22)",
              color: canSubmit ? "#130E0B" : "#857263",
              cursor: canSubmit ? "pointer" : "not-allowed",
              boxShadow: canSubmit ? "0 6px 24px rgba(242,169,59,0.26)" : "none",
            }}
          >
            <Film className="w-4 h-4" aria-hidden="true" />
            <span>{isSubmitting ? "Creating Gallery…" : "Publish Collaborative Gallery"}</span>
          </button>
        </div>
      </form>
    </>
  );
}

function Section({
  title,
  Icon,
  children,
}: {
  title: string;
  Icon: LucideIcon;
  children: React.ReactNode;
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
    >
      <div className="flex items-center gap-2 mb-4 pb-3 border-b border-[#F2A93B]/14">
        <Icon className="w-4 h-4 text-[#F2A93B]" aria-hidden="true" />
        <h2
          className="text-base font-semibold text-[#F7F1E8]"
          style={{ fontFamily: "var(--font-playfair), serif" }}
        >
          {title}
        </h2>
      </div>
      {children}
    </motion.section>
  );
}
