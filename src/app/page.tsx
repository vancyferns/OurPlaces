"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import {
  Film,
  Cloud,
  ShieldCheck,
  Users,
  Plus,
  ArrowRight,
  Images,
} from "lucide-react";
import { useAuth } from "@/contexts/auth-context";
import { directus, readItems, type Memory } from "@/lib/directus";
import { MemoryCard } from "@/components/memory-card";
import { KeepslyLogo } from "@/components/keepsly-logo";

import goaSunsetImg from "@/assets/images/goa_coastal_sunset_1796664549390.jpg";
import wayanadMistImg from "@/assets/images/wayanad_mist_hike_1796664548335.jpg";
import rooftopSketchImg from "@/assets/images/rooftop_sketch_night_1796664549193.jpg";
import bonfireBeachImg from "@/assets/images/bonfire_beach_friends_1796664550832.jpg";
import projectorNightImg from "@/assets/images/vintage_film_projector_1796664550461.jpg";

type HomeFilter = "all" | "collaborating" | "shared";

const SHOWCASE_FRAMES = [
  {
    src: goaSunsetImg,
    title: "Goa Coastal Trip",
    meta: "Anjuna · 3 collaborators · Downloads locked",
    aspect: "aspect-[4/3]",
  },
  {
    src: wayanadMistImg,
    title: "Wayanad Dawn Ridge",
    meta: "Chembra Peak · Collaborator roll",
    aspect: "aspect-[3/4]",
  },
  {
    src: bonfireBeachImg,
    title: "Midnight Bonfire",
    meta: "Arjun's Cloudinary · Close circle only",
    aspect: "aspect-[4/3]",
  },
  {
    src: rooftopSketchImg,
    title: "Rooftop Sketchbook",
    meta: "Bengaluru · Only creator",
    aspect: "aspect-[3/4]",
  },
  {
    src: projectorNightImg,
    title: "16mm Film Night",
    meta: "Indiranagar · 2 viewers",
    aspect: "aspect-square",
  },
];

export default function HomePage() {
  const { user, isLoading } = useAuth();
  const [memories, setMemories] = useState<Memory[]>([]);
  const [loadingMemories, setLoadingMemories] = useState(false);
  const [filter, setFilter] = useState<HomeFilter>("all");

  useEffect(() => {
    if (!user) return;
    let active = true;
    Promise.resolve().then(() => {
      if (active) setLoadingMemories(true);
    });
    directus
      .request(
        readItems("memories", {
          filter: { status: { _eq: "published" } },
          sort: ["-date"],
          limit: 12,
        })
      )
      .then((data) => {
        if (active) setMemories(data as Memory[]);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingMemories(false);
      });

    return () => {
      active = false;
    };
  }, [user]);

  if (isLoading) {
    return (
      <div className="min-h-[80dvh] flex items-center justify-center bg-[#130E0B]">
        <div
          className="w-8 h-8 rounded-full border-2 animate-spin"
          style={{ borderColor: "rgba(242,169,59,0.28)", borderTopColor: "#F2A93B" }}
          aria-label="Loading Keepsly"
        />
      </div>
    );
  }

  // ─── GUEST LANDING PAGE ─────────────────────────────────────────────────────
  if (!user) {
    return (
      <main
        id="home-page"
        className="min-h-dvh px-4 sm:px-6 lg:px-10 py-6 sm:py-12"
        style={{
          background:
            "radial-gradient(ellipse at 15% 10%, rgba(242,169,59,0.14) 0%, transparent 45%), radial-gradient(ellipse at 85% 85%, rgba(232,93,63,0.12) 0%, transparent 45%), radial-gradient(ellipse at 50% 60%, rgba(45,149,150,0.07) 0%, transparent 55%), #130E0B",
        }}
      >
        <div className="max-w-6xl mx-auto">
          <header className="flex items-center justify-between gap-3 pb-7 sm:pb-12">
            <KeepslyLogo
              size={30}
              wordmarkClassName="text-xl sm:text-2xl font-bold text-[#F7F1E8]"
            />
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <Link
                href="/login"
                className="inline-flex items-center justify-center px-3.5 sm:px-4 min-h-[44px] rounded-xl text-sm font-medium text-[#F7F1E8] hover:text-[#F2A93B] transition-colors whitespace-nowrap"
              >
                Sign In
              </Link>
              <Link
                href="/signup"
                className="inline-flex items-center justify-center px-4 sm:px-5 min-h-[44px] rounded-xl text-sm font-semibold whitespace-nowrap transition-transform active:scale-[0.98]"
                style={{
                  background: "linear-gradient(135deg, #F2A93B, #E85D3F)",
                  color: "#130E0B",
                }}
              >
                Get Started
              </Link>
            </div>
          </header>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-5 space-y-5"
            >
              <p className="text-xs font-mono tracking-wider uppercase text-[#F2A93B]">
                Private Collaborative Albums · Your Cloud
              </p>

              <h1
                className="text-3xl sm:text-5xl lg:text-[3.4rem] leading-[1.08] font-bold text-[#F7F1E8]"
                style={{ fontFamily: "var(--font-playfair), serif", textWrap: "balance" }}
              >
                Every trip. Every friend&apos;s camera roll. One gallery.
              </h1>

              <p className="text-sm sm:text-base leading-relaxed text-[#B3A293] max-w-lg">
                Build shared trip galleries with the friends who went—each collaborator uploads from
                their own Cloudinary account, trusted viewers browse and comment, and you lock
                downloads and resharing whenever privacy comes first.
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                <Link
                  href="/signup"
                  id="get-started-btn"
                  className="inline-flex items-center justify-center gap-2 px-7 min-h-[48px] rounded-xl font-semibold text-sm transition-transform duration-150 active:scale-[0.98]"
                  style={{
                    background: "linear-gradient(135deg, #F2A93B, #E85D3F)",
                    color: "#130E0B",
                    boxShadow: "0 6px 24px rgba(242,169,59,0.28)",
                  }}
                >
                  Create Your Circle
                </Link>
                <Link
                  href="/login"
                  className="inline-flex items-center justify-center gap-2 px-7 min-h-[48px] rounded-xl font-medium text-sm transition-transform duration-150 active:scale-[0.98]"
                  style={{
                    background: "rgba(34,25,19,0.85)",
                    border: "1px solid rgba(242,169,59,0.28)",
                    color: "#F2A93B",
                  }}
                >
                  <span>Try Demo Circle</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
                </Link>
              </div>
            </motion.div>

            {/* Mobile horizontal swipe filmstrip -> Desktop masonry grid */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.12, duration: 0.5 }}
              className="lg:col-span-7"
            >
              <div className="columns-2 sm:columns-3 gap-3 sm:gap-3.5 space-y-3 sm:space-y-3.5">
                {SHOWCASE_FRAMES.map((frame) => (
                  <figure
                    key={frame.title}
                    className="break-inside-avoid rounded-2xl overflow-hidden bg-[#221913] border border-[#F2A93B]/15 shadow-xl"
                  >
                    <div className={`relative w-full ${frame.aspect} bg-[#1A130F] overflow-hidden`}>
                      <Image
                        src={frame.src}
                        alt={frame.title}
                        fill
                        sizes="(max-width: 640px) 46vw, 240px"
                        className="object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <figcaption className="px-3 py-2.5">
                      <p
                        className="text-xs sm:text-sm font-semibold text-[#F7F1E8] truncate"
                        style={{ fontFamily: "var(--font-playfair), serif" }}
                      >
                        {frame.title}
                      </p>
                      <p className="text-[11px] text-[#B3A293] truncate mt-0.5">{frame.meta}</p>
                    </figcaption>
                  </figure>
                ))}
              </div>
            </motion.div>
          </div>

          <section className="mt-12 sm:mt-20 grid grid-cols-1 md:grid-cols-3 gap-3.5 sm:gap-4">
            {[
              {
                Icon: Film,
                accent: "#F2A93B",
                title: "Multi-Friend Trip Rolls",
                desc: "Invite the exact friends from your trip as Collaborators so everyone drops their photos into one shared gallery.",
              },
              {
                Icon: Cloud,
                accent: "#2D9596",
                title: "Per-Friend Cloud Ownership",
                desc: "Each friend connects their own Cloudinary account—photos stay in the uploader's personal cloud, never platform lock-in.",
              },
              {
                Icon: ShieldCheck,
                accent: "#E85D3F",
                title: "Owner-Locked Privacy Rules",
                desc: "Give close ones Viewer access to browse and comment while disabling photo downloads and resharing gallery-wide.",
              },
            ].map(({ Icon, accent, title, desc }) => (
              <div
                key={title}
                className="p-4 sm:p-6 rounded-2xl bg-[#221913]/85 border border-[#F2A93B]/14"
              >
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center mb-3.5"
                  style={{ background: `${accent}20`, color: accent }}
                >
                  <Icon className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
                </div>
                <h2
                  className="text-base sm:text-lg font-semibold text-[#F7F1E8] mb-1.5"
                  style={{ fontFamily: "var(--font-playfair), serif" }}
                >
                  {title}
                </h2>
                <p className="text-xs sm:text-sm leading-relaxed text-[#B3A293]">{desc}</p>
              </div>
            ))}
          </section>
        </div>
      </main>
    );
  }

  // ─── AUTHENTICATED SOCIAL HOME HUB ──────────────────────────────────────────
  const firstName = user.first_name ?? "friend";
  const collabCount = memories.filter(
    (m) => m.my_role === "owner" || m.my_role === "collaborator"
  ).length;
  const totalFrames = memories.reduce((sum, m) => sum + (m.frame_count ?? 0), 0);

  const visibleMemories = memories.filter((m) => {
    if (filter === "collaborating") return m.my_role === "owner" || m.my_role === "collaborator";
    if (filter === "shared") return m.my_role === "viewer" || m.my_role === "collaborator";
    return true;
  });

  return (
    <main
      id="home-page"
      className="min-h-dvh pb-24 md:pb-14"
      style={{
        background:
          "radial-gradient(ellipse at top left, rgba(242,169,59,0.1) 0%, transparent 48%), radial-gradient(ellipse at bottom right, rgba(45,149,150,0.08) 0%, transparent 50%), #130E0B",
      }}
    >
      {/* Mobile-first compact hero header */}
      <section className="pt-4 sm:pt-10 pb-4 sm:pb-7 px-3.5 sm:px-6 max-w-6xl mx-auto">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 sm:gap-6">
          <div>
            <p className="text-xs font-mono text-[#F2A93B] mb-1">
              Welcome back, {firstName}
            </p>
            <h1
              className="text-2xl sm:text-5xl font-bold text-[#F7F1E8] leading-tight"
              style={{ fontFamily: "var(--font-playfair), serif", textWrap: "balance" }}
            >
              Your Shared Film Archive
            </h1>
            <p className="text-xs sm:text-sm text-[#B3A293] mt-1.5">
              <span className="font-mono tabular-nums text-[#F7F1E8]">{memories.length}</span>{" "}
              galleries ·{" "}
              <span className="font-mono tabular-nums text-[#F7F1E8]">{collabCount}</span>{" "}
              collaborative ·{" "}
              <span className="font-mono tabular-nums text-[#F7F1E8]">{totalFrames}</span> frames
            </p>
          </div>

          <div className="grid grid-cols-2 sm:flex items-center gap-2.5 sm:gap-3 shrink-0">
            <Link
              href="/memory/new"
              id="hero-create-btn"
              className="inline-flex items-center justify-center gap-1.5 px-3.5 sm:px-5 min-h-[46px] rounded-xl font-semibold text-xs sm:text-sm whitespace-nowrap transition-transform active:scale-[0.98]"
              style={{
                background: "linear-gradient(135deg, #F2A93B, #E85D3F)",
                color: "#130E0B",
                boxShadow: "0 4px 18px rgba(242,169,59,0.24)",
              }}
            >
              <Plus className="w-4 h-4 shrink-0" strokeWidth={2.5} aria-hidden="true" />
              <span>New Gallery</span>
            </Link>
            <Link
              href="/timeline"
              className="inline-flex items-center justify-center gap-1.5 px-3.5 sm:px-5 min-h-[46px] rounded-xl font-medium text-xs sm:text-sm whitespace-nowrap bg-[#221913] border border-[#F2A93B]/25 text-[#F2A93B] hover:border-[#F2A93B]/50 transition-colors"
            >
              <span>Full Feed</span>
              <ArrowRight className="w-4 h-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* Thumb-friendly filter strip & quick settings */}
        <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5" role="tablist">
            {[
              { id: "all" as const, label: "All Galleries" },
              { id: "collaborating" as const, label: "Can Upload" },
              { id: "shared" as const, label: "Shared With Me" },
            ].map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(tab.id)}
                  className="px-4 min-h-[42px] rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-all active:scale-95"
                  style={{
                    background: active ? "linear-gradient(135deg, #F2A93B, #E85D3F)" : "#221913",
                    color: active ? "#130E0B" : "#B3A293",
                    border: active ? "1px solid transparent" : "1px solid rgba(242,169,59,0.16)",
                  }}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 text-xs">
            <Link
              href="/friends"
              className="inline-flex items-center gap-1.5 px-3.5 min-h-[42px] rounded-xl bg-[#221913] border border-[#2D9596]/35 text-[#85D3D4] hover:border-[#2D9596]/60 transition-colors whitespace-nowrap"
            >
              <Users className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />
              <span>Circle</span>
            </Link>
            <Link
              href="/settings"
              className="inline-flex items-center gap-1.5 px-3.5 min-h-[42px] rounded-xl bg-[#221913] border border-[#6E9F66]/35 text-[#B4D8AE] hover:border-[#6E9F66]/60 transition-colors whitespace-nowrap"
            >
              <Cloud className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />
              <span>Cloud Storage</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Mobile single-col Instagram-grade gallery stream -> Desktop Masonry */}
      <section className="px-3.5 sm:px-6 max-w-6xl mx-auto">
        {loadingMemories ? (
          <div className="columns-1 sm:columns-2 lg:columns-3 gap-4 sm:gap-5 space-y-4 sm:space-y-5">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="skeleton h-72 rounded-2xl break-inside-avoid" />
            ))}
          </div>
        ) : visibleMemories.length === 0 ? (
          <div className="rounded-2xl p-8 sm:p-12 text-center bg-[#221913]/80 border border-[#F2A93B]/15">
            <div className="w-12 h-12 rounded-2xl bg-[#F2A93B]/15 text-[#F2A93B] flex items-center justify-center mx-auto mb-3">
              <Images className="w-6 h-6" strokeWidth={1.8} aria-hidden="true" />
            </div>
            <h2
              className="text-xl text-[#F7F1E8] mb-1.5"
              style={{ fontFamily: "var(--font-playfair), serif" }}
            >
              No galleries in this view yet
            </h2>
            <p className="text-sm text-[#B3A293] mb-5">
              Start a collaborative trip gallery and invite your circle.
            </p>
            <Link
              href="/memory/new"
              className="inline-flex items-center justify-center gap-1.5 px-6 min-h-[46px] rounded-xl text-sm font-semibold"
              style={{
                background: "linear-gradient(135deg, #F2A93B, #E85D3F)",
                color: "#130E0B",
              }}
            >
              <Plus className="w-4 h-4" strokeWidth={2.5} aria-hidden="true" />
              <span>Create Gallery</span>
            </Link>
          </div>
        ) : (
          <div className="columns-1 sm:columns-2 lg:columns-3 gap-4 sm:gap-5 space-y-4 sm:space-y-5">
            {visibleMemories.map((memory, idx) => (
              <div key={memory.id} className="break-inside-avoid">
                <MemoryCard memory={memory} index={idx} />
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
