"use client";

import { motion, type Variants } from "framer-motion";
import Link from "next/link";
import { useAuth } from "@/contexts/auth-context";

const FEATURES = [
  {
    href: "/timeline",
    icon: "📸",
    title: "Timeline",
    description: "Browse shared memories as a polaroid wall",
    color: "rgba(200,169,110,0.1)",
    border: "rgba(200,169,110,0.2)",
  },
  {
    href: "/map",
    icon: "🗺️",
    title: "Memory Map",
    description: "Explore every place you've been together",
    color: "rgba(115,158,105,0.1)",
    border: "rgba(115,158,105,0.2)",
  },
  {
    href: "/capsules",
    icon: "📦",
    title: "Capsules",
    description: "Time-locked collections waiting to open",
    color: "rgba(192,77,51,0.1)",
    border: "rgba(192,77,51,0.2)",
  },
  {
    href: "/future",
    icon: "✉️",
    title: "Future Messages",
    description: "Words sealed until the right moment arrives",
    color: "rgba(85,122,77,0.1)",
    border: "rgba(85,122,77,0.2)",
  },
];

const containerVariants: Variants = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.06, delayChildren: 0.1 },
  },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0 },
};

export default function HomePage() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-[80dvh] flex items-center justify-center" style={{ background: "#1a1410" }}>
        <div
          className="w-8 h-8 rounded-full border-2 animate-spin"
          style={{ borderColor: "rgba(200,169,110,0.3)", borderTopColor: "#c8a96e" }}
          aria-label="Loading"
        />
      </div>
    );
  }

  // ─── GUEST LANDING PAGE ──────────────────────────────────────────────────────
  if (!user) {
    return (
      <main
        id="home-page"
        className="min-h-dvh flex flex-col justify-center px-4 sm:px-6 py-10 sm:py-16"
        style={{
          background:
            "radial-gradient(ellipse at top left, rgba(200,169,110,0.08) 0%, transparent 50%), radial-gradient(ellipse at bottom right, rgba(192,77,51,0.06) 0%, transparent 50%), #1a1410",
        }}
      >
        <div className="max-w-3xl mx-auto text-center space-y-6 sm:space-y-8">
          <motion.div
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.45, type: "spring" }}
            className="text-4xl sm:text-5xl mx-auto w-16 h-16 sm:w-20 sm:h-20 rounded-2xl flex items-center justify-center"
            style={{
              background: "rgba(200,169,110,0.08)",
              border: "1px solid rgba(200,169,110,0.18)",
            }}
          >
            📸
          </motion.div>

          <motion.div
            initial={{ y: 18, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.08, duration: 0.45 }}
            className="space-y-3"
          >
            <h1
              className="text-4xl sm:text-6xl md:text-7xl leading-[1.08] font-serif"
              style={{
                fontFamily: "var(--font-playfair), serif",
                color: "#f0ebe6",
                fontWeight: 700,
              }}
            >
              Our Places
            </h1>
            <p
              className="text-lg sm:text-2xl max-w-xl mx-auto"
              style={{ color: "#c8a96e", fontFamily: "var(--font-playfair), serif" }}
            >
              A private scrapbook stored on your own cloud.
            </p>
          </motion.div>

          <motion.p
            initial={{ y: 14, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.14, duration: 0.45 }}
            className="text-sm sm:text-base max-w-lg mx-auto leading-relaxed"
            style={{ color: "#9c8878", fontFamily: "var(--font-inter), sans-serif" }}
          >
            Keep photos and videos in your own Cloudinary account and decide on every post exactly
            which friends can view them.
          </motion.p>

          <motion.div
            initial={{ y: 12, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2, duration: 0.4 }}
            className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-2"
          >
            <Link
              href="/signup"
              id="get-started-btn"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 min-h-[48px] rounded-xl font-semibold text-sm transition-transform duration-150 active:scale-[0.98]"
              style={{
                background: "linear-gradient(135deg, #c8a96e, #dba462)",
                color: "#1a1410",
                fontFamily: "var(--font-inter), sans-serif",
                boxShadow: "0 4px 20px rgba(200,169,110,0.25)",
              }}
            >
              Get Started
            </Link>
            <Link
              href="/login"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 min-h-[48px] rounded-xl font-medium text-sm transition-transform duration-150 active:scale-[0.98]"
              style={{
                background: "rgba(200,169,110,0.08)",
                border: "1px solid rgba(200,169,110,0.2)",
                color: "#c8a96e",
                fontFamily: "var(--font-inter), sans-serif",
              }}
            >
              Sign In
            </Link>
          </motion.div>
        </div>

        {/* Feature Highlights */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25, duration: 0.5 }}
          className="max-w-4xl mx-auto mt-10 sm:mt-16 grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-5 w-full"
        >
          {[
            { icon: "☁️", title: "Your Cloud, Your Media", desc: "Connect your own Cloudinary account so photos and videos stay under your ownership." },
            { icon: "🔐", title: "Per-Post Friend Access", desc: "Share a trip with 3 of your 5 friends and keep every asset private from everyone else." },
            { icon: "🗺️", title: "Shared Memory Map", desc: "Pin trips and moments on a live interactive map to revisit everywhere you traveled." },
            { icon: "📦", title: "Time Capsules & Voice", desc: "Seal voice notes, letters, and photo threads until a chosen future date." },
          ].map(({ icon, title, desc }) => (
            <div
              key={title}
              className="p-4 sm:p-5 rounded-2xl flex items-start gap-3.5"
              style={{
                background: "rgba(45,36,25,0.45)",
                border: "1px solid rgba(200,169,110,0.1)",
              }}
            >
              <span className="text-2xl sm:text-3xl shrink-0" aria-hidden="true">{icon}</span>
              <div>
                <h3
                  className="font-semibold font-serif text-sm sm:text-base mb-1 text-[#f0ebe6]"
                  style={{ fontFamily: "var(--font-playfair), serif" }}
                >
                  {title}
                </h3>
                <p
                  className="text-xs sm:text-sm leading-relaxed"
                  style={{ color: "#9c8878", fontFamily: "var(--font-inter), sans-serif" }}
                >
                  {desc}
                </p>
              </div>
            </div>
          ))}
        </motion.div>
      </main>
    );
  }

  // ─── AUTHENTICATED USER DASHBOARD ───────────────────────────────────────────
  const firstName = user.first_name ?? "friend";

  return (
    <main
      id="home-page"
      className="min-h-dvh pb-24 md:pb-12"
      style={{
        background:
          "radial-gradient(ellipse at top left, rgba(200,169,110,0.08) 0%, transparent 50%), radial-gradient(ellipse at bottom right, rgba(192,77,51,0.06) 0%, transparent 50%), #1a1410",
      }}
    >
      {/* Hero */}
      <section className="pt-6 sm:pt-14 pb-6 sm:pb-10 px-4 sm:px-6 max-w-5xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        >
          <p
            className="text-xs sm:text-sm mb-2"
            style={{ color: "#c8a96e", fontFamily: "var(--font-inter), sans-serif" }}
          >
            Welcome back, {firstName}
          </p>
          <h1
            className="text-3xl sm:text-5xl md:text-6xl mb-2.5 leading-tight"
            style={{
              fontFamily: "var(--font-playfair), serif",
              color: "#f0ebe6",
              fontWeight: 700,
            }}
          >
            Our Places
          </h1>
          <p
            className="text-sm sm:text-base max-w-lg leading-relaxed"
            style={{ color: "#9c8878", fontFamily: "var(--font-inter), sans-serif" }}
          >
            Your private archive—hosted in your own cloud and shared only with the friends you pick.
          </p>
        </motion.div>

        {/* Mobile-first 2-column primary CTA strip */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.4 }}
          className="mt-6 grid grid-cols-2 sm:flex sm:flex-wrap gap-3"
        >
          <Link
            href="/memory/new"
            id="hero-create-btn"
            className="inline-flex items-center justify-center gap-2 px-4 sm:px-6 min-h-[48px] rounded-xl font-semibold text-sm transition-transform duration-150 active:scale-[0.98]"
            style={{
              background: "linear-gradient(135deg, #c8a96e, #dba462)",
              color: "#1a1410",
              fontFamily: "var(--font-inter), sans-serif",
              boxShadow: "0 4px 18px rgba(200,169,110,0.22)",
            }}
          >
            <span aria-hidden="true">+</span> Add Memory
          </Link>
          <Link
            href="/timeline"
            className="inline-flex items-center justify-center gap-2 px-4 sm:px-6 min-h-[48px] rounded-xl font-medium text-sm transition-transform duration-150 active:scale-[0.98]"
            style={{
              background: "rgba(200,169,110,0.1)",
              border: "1px solid rgba(200,169,110,0.22)",
              color: "#c8a96e",
              fontFamily: "var(--font-inter), sans-serif",
            }}
          >
            Timeline →
          </Link>
        </motion.div>
      </section>

      {/* Feature grid — interactive tap rows on mobile, 2x2 cards on tablet+ */}
      <section className="px-4 sm:px-6 pb-8 sm:pb-12 max-w-5xl mx-auto">
        <h2
          className="text-xs font-medium tracking-wider mb-3.5 sm:mb-5"
          style={{ color: "#7a6650", fontFamily: "var(--font-inter), sans-serif" }}
        >
          Explore Spaces
        </h2>

        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4"
        >
          {FEATURES.map(({ href, icon, title, description, color, border }) => (
            <motion.div key={href} variants={itemVariants}>
              <Link
                href={href}
                id={`feature-${title.toLowerCase().replace(/\s+/g, "-")}`}
                className="flex items-center sm:items-start gap-3.5 sm:gap-4 p-4 sm:p-5 min-h-[68px] rounded-2xl transition-all duration-200 group active:scale-[0.99] sm:hover:-translate-y-0.5"
                style={{
                  background: color,
                  border: `1px solid ${border}`,
                }}
              >
                <span className="text-2xl sm:text-3xl shrink-0" aria-hidden="true">{icon}</span>
                <div className="min-w-0 flex-1">
                  <h3
                    className="font-semibold mb-0.5 sm:mb-1 truncate"
                    style={{
                      fontFamily: "var(--font-playfair), serif",
                      color: "#f0ebe6",
                      fontSize: "1.05rem",
                    }}
                  >
                    {title}
                  </h3>
                  <p
                    className="text-xs sm:text-sm leading-snug line-clamp-2"
                    style={{ color: "#9c8878", fontFamily: "var(--font-inter), sans-serif" }}
                  >
                    {description}
                  </p>
                </div>
                <span
                  className="ml-auto text-base sm:text-lg opacity-70 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity self-center shrink-0"
                  style={{ color: "#c8a96e" }}
                  aria-hidden="true"
                >
                  →
                </span>
              </Link>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* User-owned cloud & privacy quick links */}
      <motion.section
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="px-4 sm:px-6 pb-8 max-w-5xl mx-auto"
      >
        <div
          className="rounded-2xl p-4 sm:p-6"
          style={{
            background: "rgba(45,36,25,0.5)",
            border: "1px solid rgba(200,169,110,0.12)",
          }}
        >
          <h2
            className="text-base sm:text-lg mb-1.5"
            style={{ fontFamily: "var(--font-playfair), serif", color: "#f0ebe6" }}
          >
            Data Ownership & Access Control
          </h2>
          <p
            className="text-xs sm:text-sm mb-4 leading-relaxed"
            style={{ color: "#9c8878", fontFamily: "var(--font-inter), sans-serif" }}
          >
            Your photos, videos, and voice notes belong in your own cloud, and every memory lets
            you pick exactly which friends can view them.
          </p>
          <div className="grid grid-cols-1 sm:flex sm:flex-wrap gap-2.5 sm:gap-3">
            <Link
              href="/settings"
              className="inline-flex items-center justify-center sm:justify-start gap-2 px-4 min-h-[44px] rounded-xl text-xs sm:text-sm font-medium active:scale-[0.98] transition-transform"
              style={{
                background: "rgba(200,169,110,0.12)",
                border: "1px solid rgba(200,169,110,0.22)",
                color: "#c8a96e",
                fontFamily: "var(--font-inter), sans-serif",
              }}
            >
              ☁️ Connect Your Cloudinary →
            </Link>
            <Link
              href="/friends"
              className="inline-flex items-center justify-center sm:justify-start gap-2 px-4 min-h-[44px] rounded-xl text-xs sm:text-sm font-medium active:scale-[0.98] transition-transform"
              style={{
                background: "rgba(85,122,77,0.16)",
                border: "1px solid rgba(115,158,105,0.28)",
                color: "#bdd2b5",
                fontFamily: "var(--font-inter), sans-serif",
              }}
            >
              👥 Manage Friends Circle →
            </Link>
          </div>
        </div>
      </motion.section>
    </main>
  );
}
