"use client";

import { useEffect, useState, useCallback, useRef, type ChangeEvent } from "react";
import { motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import {
  directus,
  readItem,
  uploadFiles,
  getThumbnailUrl,
  getAssetUrl,
  fetchFriendsData,
  getCloudinaryStatus,
  updateMemoryAccess,
  addGalleryFrames,
  toggleGalleryLike,
  reshareGallery,
  type Memory,
  type DirectusUser,
  type VisibilityMode,
  type CloudinaryStatus,
  type GalleryFrame,
} from "@/lib/directus";
import { useRequireAuth, useAuth } from "@/contexts/auth-context";
import {
  ArrowLeft,
  Check,
  Globe,
  Heart,
  Inbox,
  Lock,
  Plus,
  RotateCcw,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Upload,
  Users,
  X,
} from "lucide-react";
import { ThreadFeed } from "@/components/thread-feed";
import { ThreadComposer } from "@/components/thread-composer";
import { LightboxModal } from "@/components/lightbox-modal";
import { CategoryIcon } from "@/components/keepsly-logo";

const CATEGORY_META: Record<string, { label: string; color: string }> = {
  school: { label: "School", color: "#6E9F66" },
  travel: { label: "Travel", color: "#2D9596" },
  birthday: { label: "Birthday", color: "#E85D3F" },
  university: { label: "University", color: "#9A7BB8" },
  everyday: { label: "Everyday", color: "#F2A93B" },
};

type Props = { memoryId: string };

export function MemoryDetail({ memoryId }: Props) {
  const { isLoading: authLoading } = useRequireAuth();
  const { user } = useAuth();
  const [memory, setMemory] = useState<Memory | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  // Lightbox state
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  // Owner Circle & Privacy Drawer state
  const [showAccessPanel, setShowAccessPanel] = useState(false);
  const [friends, setFriends] = useState<DirectusUser[]>([]);
  const [editVisibility, setEditVisibility] = useState<VisibilityMode>("selected_friends");
  const [editCollaborators, setEditCollaborators] = useState<string[]>([]);
  const [editViewers, setEditViewers] = useState<string[]>([]);
  const [editAllowDownloads, setEditAllowDownloads] = useState(false);
  const [editAllowReshare, setEditAllowReshare] = useState(false);
  const [isSavingAccess, setIsSavingAccess] = useState(false);

  // Collaborator multi-photo roll uploader state
  const rollInputRef = useRef<HTMLInputElement>(null);
  const [cloudStatus, setCloudStatus] = useState<CloudinaryStatus | null>(null);
  const [rollCaption, setRollCaption] = useState("");
  const [isUploadingRoll, setIsUploadingRoll] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  const loadMemoryDetail = useCallback(async () => {
    const data = await directus.request(
      readItem("memories", memoryId, {
        fields: [
          "id",
          "title",
          "description",
          "date",
          "category",
          "memory_color",
          "location_name",
          "cover_image",
          "created_by",
          "status",
        ],
      })
    );
    return data as Memory;
  }, [memoryId]);

  const fetchMemory = useCallback(async () => {
    try {
      const data = await loadMemoryDetail();
      setMemory(data);
      setError(null);
    } catch (err: unknown) {
      const status = (err as { response?: { status: number } })?.response?.status;
      if (status === 403) {
        setError("You don't have permission to view this gallery.");
      } else if (status === 404) {
        setError("This gallery doesn't exist.");
      } else {
        setError("Couldn't load this gallery. Please try again.");
      }
    } finally {
      setIsLoading(false);
    }
  }, [loadMemoryDetail]);

  useEffect(() => {
    if (authLoading) return;
    let active = true;
    loadMemoryDetail()
      .then((data) => {
        if (active) {
          setMemory(data);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (!active) return;
        const status = (err as { response?: { status: number } })?.response?.status;
        if (status === 403) {
          setError("You don't have permission to view this gallery.");
        } else if (status === 404) {
          setError("This gallery doesn't exist.");
        } else {
          setError("Couldn't load this gallery. Please try again.");
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [authLoading, loadMemoryDetail]);

  useEffect(() => {
    if (authLoading) return;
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
  }, [authLoading]);

  const handleEntryAdded = useCallback(() => {
    setRefreshKey((k) => k + 1);
  }, []);

  async function handleSaveAccess() {
    if (!memory) return;
    setIsSavingAccess(true);
    setActionFeedback(null);
    try {
      const updated = await updateMemoryAccess(memory.id, {
        visibility: editVisibility,
        collaborators: editVisibility === "private" ? [] : editCollaborators,
        viewers: editVisibility === "selected_friends" ? editViewers : [],
        allow_downloads: editAllowDownloads,
        allow_reshare: editAllowReshare,
      });
      setMemory(updated);
      setShowAccessPanel(false);
      setActionFeedback("Circle roles and privacy rules updated.");
    } catch {
      setActionFeedback("Could not update privacy settings.");
    } finally {
      setIsSavingAccess(false);
    }
  }

  async function handleToggleGalleryLike() {
    if (!memory) return;
    const prevLiked = Boolean(memory.liked_by_me);
    const prevCount = memory.like_count ?? 0;
    setMemory((m) =>
      m
        ? {
            ...m,
            liked_by_me: !prevLiked,
            like_count: Math.max(0, prevCount + (prevLiked ? -1 : 1)),
          }
        : m
    );
    try {
      const res = await toggleGalleryLike(memory.id);
      setMemory((m) =>
        m ? { ...m, liked_by_me: res.liked, like_count: res.like_count } : m
      );
    } catch {
      setMemory((m) =>
        m ? { ...m, liked_by_me: prevLiked, like_count: prevCount } : m
      );
    }
  }

  async function handleReshare() {
    if (!memory) return;
    if (!memory.allow_reshare) {
      setActionFeedback("Resharing is disabled by the gallery owner.");
      return;
    }
    try {
      const res = await reshareGallery(memory.id);
      const url = `${window.location.origin}${res.sharePath}`;
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        setActionFeedback("Gallery link copied for your circle.");
      } else {
        setActionFeedback(`Share link ready: ${res.sharePath}`);
      }
    } catch (err: unknown) {
      setActionFeedback((err as Error)?.message || "Resharing is disabled.");
    }
  }

  async function handleRollUpload(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0 || !memory) return;

    setIsUploadingRoll(true);
    setActionFeedback(null);
    try {
      const fd = new FormData();
      files.slice(0, 10).forEach((f) => fd.append("file", f, f.name));
      const uploaded = await directus.request(uploadFiles(fd));
      const uploadedArr = Array.isArray(uploaded) ? uploaded : [uploaded];
      const assetIds = uploadedArr
        .map((item) => (item as { id?: string })?.id)
        .filter((id): id is string => Boolean(id));

      if (assetIds.length === 0) {
        throw new Error("No files uploaded");
      }

      const result = await addGalleryFrames(memory.id, {
        assetIds,
        caption: rollCaption.trim() || undefined,
      });

      setMemory((prev) =>
        prev
          ? {
              ...prev,
              frames: result.frames,
              frame_count: result.frames.length,
            }
          : prev
      );
      setRollCaption("");
      setRefreshKey((k) => k + 1);
      setActionFeedback(
        `Added ${assetIds.length} ${assetIds.length === 1 ? "frame" : "frames"} from ${
          cloudStatus?.configured ? `your Cloudinary (${cloudStatus.cloudName})` : "your session roll"
        }.`
      );
    } catch (err: unknown) {
      setActionFeedback((err as Error)?.message || "Failed to add photos to gallery.");
    } finally {
      setIsUploadingRoll(false);
      if (rollInputRef.current) rollInputRef.current.value = "";
    }
  }

  function handleFrameLiked(assetId: string, liked: boolean, likeCount: number) {
    setMemory((prev) => {
      if (!prev || !prev.frames) return prev;
      return {
        ...prev,
        frames: prev.frames.map((f) =>
          f.id === assetId ? { ...f, liked_by_me: liked, like_count: likeCount } : f
        ),
      };
    });
  }

  if (isLoading || authLoading) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-[#130E0B]">
        <div
          className="w-8 h-8 rounded-full border-2 animate-spin"
          style={{ borderColor: "rgba(242,169,59,0.28)", borderTopColor: "#F2A93B" }}
          aria-label="Loading gallery"
        />
      </div>
    );
  }

  if (error || !memory) {
    return (
      <div className="min-h-dvh flex items-center justify-center px-5 bg-[#130E0B]">
        <div className="text-center max-w-sm">
          <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-[#221913] border border-[#F2A93B]/20 flex items-center justify-center text-[#F2A93B]">
            <Inbox className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1
            className="text-2xl mb-2 text-[#F7F1E8]"
            style={{ fontFamily: "var(--font-playfair), serif" }}
          >
            {error ?? "Gallery not found"}
          </h1>
          <p className="text-sm mb-6 text-[#B3A293]">
            Only invited collaborators and viewers can open private trip galleries.
          </p>
          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                setIsLoading(true);
                setError(null);
                void fetchMemory();
              }}
              className="inline-flex items-center gap-1.5 text-sm px-4 min-h-[44px] rounded-xl bg-[#F2A93B]/15 text-[#F2A93B] border border-[#F2A93B]/30"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              Try again
            </button>
            <Link
              href="/timeline"
              className="inline-flex items-center gap-1.5 text-sm px-4 min-h-[44px] rounded-xl text-[#B3A293] hover:text-[#F7F1E8]"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              Back to Feed
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const coverFileId =
    typeof memory.cover_image === "string"
      ? memory.cover_image
      : memory.cover_image?.id ?? null;

  const coverUrl = coverFileId
    ? getThumbnailUrl(coverFileId, { width: 1200, height: 640, fit: "cover", format: "webp", quality: 86 })
    : null;

  const catMeta = CATEGORY_META[memory.category] ?? CATEGORY_META.everyday;
  const formattedDate = memory.date
    ? new Date(memory.date).toLocaleDateString("en-IN", {
        weekday: "short",
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "";

  const isOwner =
    Boolean(user) &&
    (typeof memory.created_by === "object" ? memory.created_by?.id : memory.created_by) ===
      user?.id;

  const myRole = memory.my_role ?? (isOwner ? "owner" : "viewer");
  const canUploadMedia = myRole === "owner" || myRole === "collaborator";
  const frames: GalleryFrame[] = memory.frames ?? [];

  const collabUsers = memory.collaborator_users ?? [];
  const viewerUsers = memory.viewer_users ?? [];

  const audienceUsers =
    memory.visibility === "selected_friends"
      ? [...collabUsers, ...viewerUsers]
      : friends;

  return (
    <main id={`memory-page-${memoryId}`} className="min-h-dvh pb-28 md:pb-24 bg-[#130E0B]">
      {/* Hero Cover */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.4 }}
        className="relative w-full overflow-hidden h-[36dvh] min-h-[240px] max-h-[420px] bg-[#1A130F]"
      >
        {coverUrl ? (
          <Image
            src={coverUrl}
            alt={memory.title}
            fill
            sizes="100vw"
            priority
            className="object-cover"
            unoptimized
          />
        ) : (
          <div
            className="w-full h-full"
            style={{
              background: `linear-gradient(135deg, #221913 0%, ${catMeta.color}44 100%)`,
            }}
          />
        )}

        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(to bottom, rgba(19,14,11,0.22) 0%, rgba(19,14,11,0.68) 62%, rgba(19,14,11,0.98) 100%)",
          }}
        />

        <div className="absolute top-3 left-3.5 sm:top-4 sm:left-6 z-10">
          <Link
            href="/timeline"
            id="back-to-timeline"
            className="inline-flex items-center gap-1.5 px-3.5 min-h-[44px] rounded-xl text-xs sm:text-sm font-medium bg-[#130E0B]/85 backdrop-blur-md text-[#F7F1E8] border border-[#F2A93B]/25 hover:border-[#F2A93B]"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Feed
          </Link>
        </div>

        <div className="absolute bottom-0 left-0 right-0 px-3.5 sm:px-6 md:px-10 pb-4 sm:pb-7 max-w-6xl mx-auto">
          <p className="inline-flex items-center gap-1.5 text-xs font-mono text-[#F2A93B] mb-1.5">
            <CategoryIcon category={memory.category} className="w-3.5 h-3.5" />
            <span>
              {catMeta.label} · {myRole.toUpperCase()} ACCESS
            </span>
          </p>
          <h1
            className="text-2xl sm:text-4xl md:text-5xl font-bold text-[#F7F1E8] leading-tight"
            style={{ fontFamily: "var(--font-playfair), serif", textWrap: "balance" }}
          >
            {memory.title}
          </h1>
        </div>
      </motion.div>

      {/* Meta + Action Bar */}
      <div className="border-b border-[#F2A93B]/15 bg-[#18120E]">
        <div className="max-w-6xl mx-auto px-3.5 sm:px-6 md:px-10 py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="space-y-1 text-xs sm:text-sm text-[#B3A293]">
            <p className="leading-relaxed">
              {[
                formattedDate,
                memory.location_name,
                `${frames.length} ${frames.length === 1 ? "frame" : "frames"}`,
                memory.allow_downloads ? "Downloads allowed" : "Downloads locked",
                memory.allow_reshare ? "Reshare allowed" : "Resharing off",
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
            <p className="text-xs text-[#857263]">
              {memory.visibility === "private"
                ? "Private gallery · Only you"
                : memory.visibility === "all_friends"
                ? `All friends · ${collabUsers.length + 1} collaborator${collabUsers.length > 0 ? "s" : ""}`
                : `Collaborators: ${
                    collabUsers.map((u) => u.first_name || u.email.split("@")[0]).join(", ") || "Only you"
                  }${
                    viewerUsers.length > 0
                      ? ` · Viewers: ${viewerUsers
                          .map((u) => u.first_name || u.email.split("@")[0])
                          .join(", ")}`
                      : ""
                  }`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleToggleGalleryLike}
              aria-pressed={Boolean(memory.liked_by_me)}
              className="inline-flex items-center gap-1.5 px-3.5 min-h-[44px] rounded-xl text-xs font-mono tabular-nums transition-colors active:scale-95"
              style={{
                background: memory.liked_by_me ? "rgba(232,93,63,0.18)" : "#221913",
                color: memory.liked_by_me ? "#E85D3F" : "#F7F1E8",
                border: memory.liked_by_me
                  ? "1px solid rgba(232,93,63,0.45)"
                  : "1px solid rgba(242,169,59,0.2)",
              }}
            >
              <Heart
                className={`w-4 h-4 ${memory.liked_by_me ? "fill-[#E85D3F]" : ""}`}
                aria-hidden="true"
              />
              <span>{memory.like_count ?? 0}</span>
            </button>

            <button
              type="button"
              onClick={handleReshare}
              className="inline-flex items-center gap-1.5 px-3.5 min-h-[44px] rounded-xl text-xs font-medium transition-colors active:scale-95"
              style={{
                background: memory.allow_reshare ? "rgba(45,149,150,0.16)" : "#221913",
                border: memory.allow_reshare
                  ? "1px solid rgba(45,149,150,0.4)"
                  : "1px solid rgba(242,169,59,0.14)",
                color: memory.allow_reshare ? "#85D3D4" : "#857263",
              }}
            >
              {memory.allow_reshare ? (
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

            {isOwner && (
              <button
                type="button"
                id="manage-access-btn"
                onClick={() => {
                  if (!showAccessPanel) {
                    setEditVisibility(memory.visibility ?? "selected_friends");
                    setEditCollaborators(memory.collaborators ?? []);
                    setEditViewers(memory.viewers ?? []);
                    setEditAllowDownloads(Boolean(memory.allow_downloads));
                    setEditAllowReshare(Boolean(memory.allow_reshare));
                  }
                  setShowAccessPanel((v) => !v);
                }}
                className="inline-flex items-center justify-center gap-1.5 text-xs sm:text-sm px-4 min-h-[44px] rounded-xl font-medium transition-transform active:scale-[0.98]"
                style={{
                  background: "rgba(242,169,59,0.15)",
                  border: "1px solid rgba(242,169,59,0.35)",
                  color: "#F2A93B",
                }}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{showAccessPanel ? "Close Privacy" : "Circle & Privacy"}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Owner Circle & Privacy Drawer — Mobile Bottom Sheet + Desktop Inline */}
      {isOwner && showAccessPanel && (
        <div className="fixed inset-0 z-50 md:static md:inset-auto flex items-end md:block bg-black/65 backdrop-blur-sm md:bg-transparent md:backdrop-blur-none">
          <section
            aria-label="Gallery audience and privacy rules"
            className="w-full max-h-[86dvh] md:max-h-none overflow-y-auto rounded-t-3xl md:rounded-none border-t md:border-t-0 border-b border-[#F2A93B]/25 bg-[#221913] pb-[max(1rem,env(safe-area-inset-bottom))] md:pb-0"
          >
            <div className="max-w-6xl mx-auto px-4 sm:px-6 md:px-10 py-4 sm:py-5 space-y-5">
              <div className="w-10 h-1 rounded-full bg-[#F2A93B]/35 mx-auto md:hidden" />

              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#F2A93B]" aria-hidden="true" />
                  <h2
                    className="text-base font-semibold text-[#F7F1E8]"
                    style={{ fontFamily: "var(--font-playfair), serif" }}
                  >
                    Gallery Audience &amp; Roles
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAccessPanel(false)}
                  aria-label="Close privacy controls"
                  className="md:hidden min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-[#B3A293] bg-[#130E0B]"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:flex sm:flex-wrap gap-2">
                {[
                  { value: "selected_friends" as const, label: "Selected Circle", Icon: Users },
                  { value: "all_friends" as const, label: "All Friends", Icon: Globe },
                  { value: "private" as const, label: "Only Me", Icon: Lock },
                ].map(({ value, label, Icon }) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setEditVisibility(value)}
                    className="inline-flex items-center justify-center sm:justify-start gap-2 px-4 min-h-[44px] rounded-xl text-xs sm:text-sm font-medium transition-colors"
                    style={{
                      background:
                        editVisibility === value
                          ? "linear-gradient(135deg, #F2A93B, #E85D3F)"
                          : "#130E0B",
                      color: editVisibility === value ? "#130E0B" : "#B3A293",
                      border: "1px solid rgba(242,169,59,0.2)",
                    }}
                  >
                    <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>

              {editVisibility !== "private" && friends.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  <div className="rounded-xl p-4 bg-[#130E0B]/70 border border-[#F2A93B]/15">
                    <p className="text-xs font-semibold text-[#F2A93B] mb-1">
                      Collaborators (Can upload photos &amp; videos)
                    </p>
                    <p className="text-[11px] text-[#857263] mb-3">
                      Friends who went on this trip and can contribute to the gallery roll.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {friends.map((f) => {
                        const active = editCollaborators.includes(f.id);
                        const name = [f.first_name, f.last_name].filter(Boolean).join(" ") || f.email;
                        return (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => {
                              setEditCollaborators((prev) =>
                                prev.includes(f.id) ? prev.filter((x) => x !== f.id) : [...prev, f.id]
                              );
                              setEditViewers((prev) => prev.filter((x) => x !== f.id));
                            }}
                            className="inline-flex items-center gap-1.5 px-3 min-h-[42px] rounded-xl text-xs transition-colors"
                            style={{
                              background: active ? "rgba(242,169,59,0.22)" : "#221913",
                              border: active
                                ? "1px solid rgba(242,169,59,0.6)"
                                : "1px solid rgba(242,169,59,0.14)",
                              color: active ? "#F7F1E8" : "#B3A293",
                            }}
                          >
                            {active ? (
                              <Check className="w-3.5 h-3.5 text-[#F2A93B]" aria-hidden="true" />
                            ) : (
                              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                            <span>{name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {editVisibility === "selected_friends" && (
                    <div className="rounded-xl p-4 bg-[#130E0B]/70 border border-[#2D9596]/25">
                      <p className="text-xs font-semibold text-[#85D3D4] mb-1">
                        Viewers (Browse, like &amp; comment only)
                      </p>
                      <p className="text-[11px] text-[#857263] mb-3">
                        Trusted close ones who can view the album without uploading media.
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {friends.map((f) => {
                          const active = editViewers.includes(f.id);
                          const name = [f.first_name, f.last_name].filter(Boolean).join(" ") || f.email;
                          return (
                            <button
                              key={f.id}
                              type="button"
                              onClick={() => {
                                setEditViewers((prev) =>
                                  prev.includes(f.id) ? prev.filter((x) => x !== f.id) : [...prev, f.id]
                                );
                                setEditCollaborators((prev) => prev.filter((x) => x !== f.id));
                              }}
                              className="inline-flex items-center gap-1.5 px-3 min-h-[42px] rounded-xl text-xs transition-colors"
                              style={{
                                background: active ? "rgba(45,149,150,0.25)" : "#221913",
                                border: active
                                  ? "1px solid rgba(45,149,150,0.65)"
                                  : "1px solid rgba(242,169,59,0.14)",
                                color: active ? "#F7F1E8" : "#B3A293",
                              }}
                            >
                              {active ? (
                                <Check className="w-3.5 h-3.5 text-[#85D3D4]" aria-hidden="true" />
                              ) : (
                                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                              )}
                              <span>{name}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Gallery-Wide Privacy Locks */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  role="switch"
                  aria-checked={editAllowDownloads}
                  onClick={() => setEditAllowDownloads((v) => !v)}
                  className="flex items-center justify-between gap-3 p-3.5 min-h-[56px] rounded-xl bg-[#130E0B]/70 border border-[#F2A93B]/15 text-left"
                >
                  <div>
                    <p className="text-xs sm:text-sm font-medium text-[#F7F1E8]">
                      Allow Photo &amp; Video Downloads
                    </p>
                    <p className="text-[11px] text-[#857263]">
                      When off, download links and right-click saving are blocked server-side.
                    </p>
                  </div>
                  <span
                    className="px-2.5 py-1 rounded-lg text-xs font-mono shrink-0"
                    style={{
                      background: editAllowDownloads
                        ? "rgba(110,159,102,0.24)"
                        : "rgba(232,93,63,0.2)",
                      color: editAllowDownloads ? "#B4D8AE" : "#F39C87",
                    }}
                  >
                    {editAllowDownloads ? "ON" : "LOCKED"}
                  </span>
                </button>

                <button
                  type="button"
                  role="switch"
                  aria-checked={editAllowReshare}
                  onClick={() => setEditAllowReshare((v) => !v)}
                  className="flex items-center justify-between gap-3 p-3.5 min-h-[56px] rounded-xl bg-[#130E0B]/70 border border-[#F2A93B]/15 text-left"
                >
                  <div>
                    <p className="text-xs sm:text-sm font-medium text-[#F7F1E8]">
                      Allow Resharing Outside Gallery
                    </p>
                    <p className="text-[11px] text-[#857263]">
                      Controls whether collaborators and viewers can share or copy the album link.
                    </p>
                  </div>
                  <span
                    className="px-2.5 py-1 rounded-lg text-xs font-mono shrink-0"
                    style={{
                      background: editAllowReshare
                        ? "rgba(45,149,150,0.24)"
                        : "rgba(232,93,63,0.2)",
                      color: editAllowReshare ? "#85D3D4" : "#F39C87",
                    }}
                  >
                    {editAllowReshare ? "ON" : "LOCKED"}
                  </span>
                </button>
              </div>

              <button
                type="button"
                disabled={isSavingAccess}
                onClick={handleSaveAccess}
                className="w-full sm:w-auto px-6 min-h-[48px] rounded-xl text-sm font-semibold transition-transform active:scale-[0.98]"
                style={{
                  background: "linear-gradient(135deg, #F2A93B, #E85D3F)",
                  color: "#130E0B",
                }}
              >
                {isSavingAccess ? "Saving…" : "Save Roles & Privacy Rules"}
              </button>
            </div>
          </section>
        </div>
      )}

      <div className="max-w-6xl mx-auto px-3.5 sm:px-6 md:px-10">
        {actionFeedback && (
          <p
            role="status"
            className="mt-4 px-4 py-3 rounded-xl text-xs sm:text-sm bg-[#221913] border border-[#F2A93B]/25 text-[#F2A93B]"
          >
            {actionFeedback}
          </p>
        )}

        {/* Journal Story */}
        {memory.description && (
          <section className="py-6 max-w-3xl" aria-label="Gallery story">
            <p
              className="text-base sm:text-lg leading-[1.8] text-[#F7F1E8]/90 whitespace-pre-wrap"
              style={{ fontFamily: "var(--font-playfair), serif" }}
            >
              {memory.description}
            </p>
          </section>
        )}

        {/* Collaborator Upload Bar OR Viewer Read-Only Notice */}
        <section className="mb-7">
          {canUploadMedia ? (
            <div className="rounded-2xl p-4 sm:p-5 bg-[#221913] border border-[#F2A93B]/20 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2
                    className="text-base font-semibold text-[#F7F1E8]"
                    style={{ fontFamily: "var(--font-playfair), serif" }}
                  >
                    Add Your Photos to This Gallery
                  </h2>
                  <p className="text-xs text-[#B3A293] mt-0.5">
                    {cloudStatus?.configured ? (
                      <>
                        Uploads directly to your Cloudinary account (
                        <span className="text-[#F2A93B]">{cloudStatus.cloudName}</span>).
                      </>
                    ) : (
                      <>
                        Using session storage ·{" "}
                        <Link href="/settings" className="underline text-[#F2A93B]">
                          Link your Cloudinary account
                        </Link>{" "}
                        so your photos stay in your own cloud.
                      </>
                    )}
                  </p>
                </div>

                <input
                  ref={rollInputRef}
                  type="file"
                  accept="image/*,video/*"
                  multiple
                  className="sr-only"
                  onChange={handleRollUpload}
                  aria-label="Upload photos or videos to gallery"
                />

                <button
                  type="button"
                  disabled={isUploadingRoll}
                  onClick={() => rollInputRef.current?.click()}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 min-h-[48px] rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 transition-transform active:scale-[0.98]"
                  style={{
                    background: "linear-gradient(135deg, #F2A93B, #E85D3F)",
                    color: "#130E0B",
                  }}
                >
                  <Upload className="w-4 h-4" aria-hidden="true" />
                  <span>{isUploadingRoll ? "Uploading roll…" : "Upload Photos / Videos"}</span>
                </button>
              </div>

              <input
                type="text"
                value={rollCaption}
                onChange={(e) => setRollCaption(e.target.value)}
                placeholder="Optional caption for the frames you upload…"
                className="w-full rounded-xl px-3.5 min-h-[44px] text-base sm:text-sm bg-[#130E0B]/80 border border-[#F2A93B]/15 text-[#F7F1E8] placeholder:text-[#857263] outline-none focus:border-[#F2A93B]"
              />
            </div>
          ) : (
            <p className="text-xs sm:text-sm text-[#85D3D4] px-4 py-3 rounded-xl bg-[#221913]/80 border border-[#2D9596]/25">
              Viewer access — you can browse the gallery, like frames, and leave comments below.
            </p>
          )}
        </section>

        {/* Gallery Masonry Photo/Video Grid */}
        <section className="mb-10" aria-label="Gallery frames">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2
              className="text-lg sm:text-xl font-semibold text-[#F7F1E8]"
              style={{ fontFamily: "var(--font-playfair), serif" }}
            >
              Photo Roll ({frames.length})
            </h2>
            <span className="text-xs font-mono text-[#857263]">
              Tap to open viewer
            </span>
          </div>

          {frames.length === 0 ? (
            <div className="rounded-2xl p-8 text-center bg-[#221913]/60 border border-[#F2A93B]/12">
              <p className="text-sm text-[#B3A293]">
                No frames uploaded yet. Collaborators can add their photos above.
              </p>
            </div>
          ) : (
            <div className="columns-2 sm:columns-3 gap-2.5 sm:gap-3.5 space-y-2.5 sm:space-y-3.5">
              {frames.map((frame, idx) => {
                const uploader =
                  frame.owner_user?.first_name ||
                  frame.owner_user?.email?.split("@")[0] ||
                  "Friend";
                const isVideo =
                  frame.resource_type === "video" || frame.mime_type.startsWith("video/");
                const aspect =
                  idx % 3 === 0 ? "aspect-[4/3]" : idx % 3 === 1 ? "aspect-[3/4]" : "aspect-square";

                return (
                  <button
                    key={frame.id}
                    type="button"
                    onClick={() => setLightboxIndex(idx)}
                    onContextMenu={(e) => {
                      if (!frame.can_download) e.preventDefault();
                    }}
                    className="group relative w-full block break-inside-avoid rounded-2xl overflow-hidden bg-[#221913] border border-[#F2A93B]/15 hover:border-[#F2A93B]/45 text-left transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F2A93B]"
                  >
                    <div className={`relative w-full ${aspect} bg-[#1A130F] overflow-hidden`}>
                      {isVideo ? (
                        <video
                          src={getAssetUrl(frame.id)}
                          muted
                          playsInline
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={getThumbnailUrl(frame.id, {
                            width: 720,
                            fit: "cover",
                            format: "webp",
                            quality: 84,
                          })}
                          alt={frame.caption || frame.filename_download}
                          referrerPolicy="no-referrer"
                          draggable={frame.can_download}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                        />
                      )}

                      <div
                        className="absolute inset-x-0 bottom-0 p-3 flex items-end justify-between gap-2"
                        style={{
                          background:
                            "linear-gradient(to top, rgba(11,8,6,0.88) 0%, transparent 100%)",
                        }}
                      >
                        <div className="min-w-0">
                          <p className="text-[11px] font-mono text-[#F2A93B] truncate">
                            {uploader}
                          </p>
                          {frame.caption && (
                            <p className="text-xs text-[#F7F1E8] truncate">{frame.caption}</p>
                          )}
                        </div>
                        <span className="inline-flex items-center gap-1 text-[11px] font-mono tabular-nums text-[#F7F1E8] shrink-0">
                          <Heart
                            className={`w-3 h-3 ${frame.liked_by_me ? "fill-[#E85D3F] text-[#E85D3F]" : ""}`}
                            aria-hidden="true"
                          />
                          <span>{frame.like_count}</span>
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Thread / Comments */}
        <section className="pt-2 pb-4 max-w-3xl" aria-label="Memory thread">
          <div className="flex items-center gap-3 mb-5 pt-5 border-t border-[#F2A93B]/15">
            <h2
              className="text-base font-semibold text-[#F7F1E8]"
              style={{ fontFamily: "var(--font-playfair), serif" }}
            >
              Circle Comments &amp; Notes
            </h2>
            <div className="flex-1 h-px bg-[#F2A93B]/15" />
          </div>

          <ThreadFeed memoryId={memoryId} refreshKey={refreshKey} />
        </section>
      </div>

      {/* Fixed Bottom Composer */}
      <div className="fixed bottom-0 left-0 right-0 z-40">
        <ThreadComposer
          memoryId={memoryId}
          myRole={myRole}
          onEntryAdded={handleEntryAdded}
          audienceUsers={audienceUsers}
        />
      </div>

      {/* Full-Screen Darkroom Lightbox Modal */}
      {lightboxIndex !== null && frames.length > 0 && (
        <LightboxModal
          memoryId={memory.id}
          memoryTitle={memory.title}
          allowReshare={Boolean(memory.allow_reshare)}
          frames={frames}
          initialIndex={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
          onFrameLiked={handleFrameLiked}
        />
      )}
    </main>
  );
}
