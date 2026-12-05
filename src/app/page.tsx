"use client";

import { motion, type Variants } from "framer-motion";
import Link from "next/link";
import { useRequireAuth } from "@/contexts/auth-context";
import { useAuth } from "@/contexts/auth-context";

const FEATURES = [
  {
    href: "/timeline",
    icon: "📸",
    title: "Timeline",
    description: "Browse all shared memories as a polaroid wall",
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
    description: "Time-locked collections waiting to be opened",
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
    transition: { staggerChildren: 0.08, delayChildren: 0.2 },
  },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 },
};

export default function HomePage() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "#1a1410" }}>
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
        className="min-h-screen flex flex-col justify-center px-6 py-16"
        style={{
          background: "radial-gradient(ellipse at top left, rgba(200,169,110,0.08) 0%, transparent 50%), radial-gradient(ellipse at bottom right, rgba(192,77,51,0.06) 0%, transparent 50%), #1a1410",
        }}
      >
        <div className="max-w-3xl mx-auto text-center space-y-8">
          {/* Logo / Icon */}
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.6, type: "spring" }}
            className="text-6xl mx-auto w-20 h-20 rounded-2xl flex items-center justify-center"
            style={{
              background: "rgba(200,169,110,0.08)",
              border: "1px solid rgba(200,169,110,0.15)",
            }}
          >
            📸
          </motion.div>

          {/* Heading */}
          <motion.div
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.1, duration: 0.6 }}
            className="space-y-3"
          >
            <h1
              className="text-6xl md:text-8xl leading-tight font-serif"
              style={{
                fontFamily: "var(--font-playfair), serif",
                color: "#f0ebe6",
                fontWeight: 700,
              }}
            >
              Our Places
            </h1>
            <p
              className="text-xl md:text-2xl max-w-xl mx-auto"
              style={{ color: "#c8a96e", fontFamily: "var(--font-playfair), serif" }}
            >
              A private digital scrapbook for your closest friend groups.
            </p>
          </motion.div>

          {/* Description */}
          <motion.p
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2, duration: 0.6 }}
            className="text-base md:text-lg max-w-lg mx-auto leading-relaxed"
            style={{ color: "#7a6650", fontFamily: "var(--font-inter), sans-serif" }}
          >
            Pin memories on an interactive map, upload polaroid photos, record voice notes, and seal collections inside time capsules to open years down the road.
          </motion.p>

          {/* CTAs */}
          <motion.div
            initial={{ y: 16, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.3, duration: 0.5 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4"
          >
            <Link
              href="/signup"
              id="get-started-btn"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl font-semibold text-sm transition-all duration-200 hover:-translate-y-1"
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
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl font-medium text-sm transition-all duration-200 hover:-translate-y-1"
              style={{
                background: "rgba(200,169,110,0.06)",
                border: "1px solid rgba(200,169,110,0.15)",
                color: "#c8a96e",
                fontFamily: "var(--font-inter), sans-serif",
              }}
            >
              Sign In
            </Link>
          </motion.div>
        </div>

        {/* Feature Highlights section */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.8 }}
          className="max-w-4xl mx-auto mt-20 grid grid-cols-1 sm:grid-cols-2 gap-6"
        >
          {[
            { icon: "🗺️", title: "Shared Memory Map", desc: "Plot locations dynamically and explore where your group has traveled over the years." },
            { icon: "📸", title: "Polaroid Timeline", desc: "Post memories, media, and comments updating instantly in realtime." },
            { icon: "📦", title: "Time Capsules", desc: "Lock multiple memories in sealed capsules that automatically open on a future date." },
            { icon: "✉️", title: "Future Messages", desc: "Leave voice notes and letters that stay sealed until a future moment." },
          ].map(({ icon, title, desc }) => (
            <div
              key={title}
              className="p-5 rounded-2xl flex items-start gap-4"
              style={{
                background: "rgba(45,36,25,0.4)",
                border: "1px solid rgba(200,169,110,0.08)",
              }}
            >
              <span className="text-3xl" aria-hidden="true">{icon}</span>
              <div>
                <h3 className="font-semibold font-serif text-sm mb-1 text-[#f0ebe6]" style={{ fontFamily: "var(--font-playfair), serif" }}>
                  {title}
                </h3>
                <p className="text-xs leading-relaxed" style={{ color: "#7a6650", fontFamily: "var(--font-inter), sans-serif" }}>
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
      className="min-h-screen pb-24 md:pb-0"
      style={{
        background: "radial-gradient(ellipse at top left, rgba(200,169,110,0.08) 0%, transparent 50%), radial-gradient(ellipse at bottom right, rgba(192,77,51,0.06) 0%, transparent 50%), #1a1410",
      }}
    >
      {/* Hero */}
      <section className="pt-16 pb-12 px-6 max-w-5xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        >
          <p
            className="text-sm mb-3"
            style={{ color: "#c8a96e", fontFamily: "var(--font-inter), sans-serif" }}
          >
            Welcome back, {firstName} ✨
          </p>
          <h1
            className="text-5xl md:text-7xl mb-4 leading-tight"
            style={{
              fontFamily: "var(--font-playfair), serif",
              color: "#f0ebe6",
              fontWeight: 700,
            }}
          >
            Our Places
          </h1>
          <p
            className="text-lg max-w-lg"
            style={{ color: "#7a6650", fontFamily: "var(--font-inter), sans-serif" }}
          >
            A private archive of everywhere you've been, everything you've felt,
            and everyone you've loved along the way.
          </p>
        </motion.div>

        {/* Quick create CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.5 }}
          className="mt-8 flex flex-wrap gap-3"
        >
          <Link
            href="/memory/new"
            id="hero-create-btn"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-semibold text-sm transition-all duration-200 hover:-translate-y-1"
            style={{
              background: "linear-gradient(135deg, #c8a96e, #dba462)",
              color: "#1a1410",
              fontFamily: "var(--font-inter), sans-serif",
              boxShadow: "0 4px 20px rgba(200,169,110,0.25)",
            }}
          >
            <span aria-hidden="true">+</span> Add a Memory
          </Link>
          <Link
            href="/timeline"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-medium text-sm transition-all duration-200 hover:-translate-y-1"
            style={{
              background: "rgba(200,169,110,0.1)",
              border: "1px solid rgba(200,169,110,0.2)",
              color: "#c8a96e",
              fontFamily: "var(--font-inter), sans-serif",
            }}
          >
            Browse Timeline →
          </Link>
        </motion.div>
      </section>

      {/* Feature grid */}
      <section className="px-6 pb-16 max-w-5xl mx-auto">
        <motion.h2
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="text-xs uppercase tracking-widest mb-6"
          style={{ color: "#5c4d37", fontFamily: "var(--font-inter), sans-serif" }}
        >
          Explore
        </motion.h2>

        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 sm:grid-cols-2 gap-4"
        >
          {FEATURES.map(({ href, icon, title, description, color, border }) => (
            <motion.div key={href} variants={itemVariants}>
              <Link
                href={href}
                id={`feature-${title.toLowerCase().replace(/\s+/g, "-")}`}
                className="flex items-start gap-4 p-5 rounded-2xl transition-all duration-300 group block hover:-translate-y-1"
                style={{
                  background: color,
                  border: `1px solid ${border}`,
                }}
              >
                <span className="text-3xl mt-0.5 flex-shrink-0" aria-hidden="true">{icon}</span>
                <div>
                  <h3
                    className="font-semibold mb-1"
                    style={{
                      fontFamily: "var(--font-playfair), serif",
                      color: "#f0ebe6",
                      fontSize: "1.1rem",
                    }}
                  >
                    {title}
                  </h3>
                  <p
                    className="text-sm leading-relaxed"
                    style={{ color: "#7a6650", fontFamily: "var(--font-inter), sans-serif" }}
                  >
                    {description}
                  </p>
                </div>
                <span
                  className="ml-auto text-lg opacity-0 group-hover:opacity-100 transition-opacity self-center flex-shrink-0"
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

      {/* Setup hint when Directus isn't configured */}
      <motion.section
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.8 }}
        className="px-6 pb-16 max-w-5xl mx-auto"
      >
        <div
          className="rounded-2xl p-6"
          style={{
            background: "rgba(45,36,25,0.5)",
            border: "1px solid rgba(200,169,110,0.1)",
          }}
        >
          <h2
            className="text-lg mb-2"
            style={{ fontFamily: "var(--font-playfair), serif", color: "#c0b0a2" }}
          >
            📋 Infrastructure Checklist
          </h2>
          <ul
            className="space-y-2 text-sm"
            style={{ color: "#7a6650", fontFamily: "var(--font-inter), sans-serif" }}
          >
            {[
              { label: "Neon DB created & connected to Directus", id: "check-neon" },
              { label: "Backblaze B2 bucket configured", id: "check-b2" },
              { label: "Directus deployed on Render", id: "check-render" },
              { label: "Interactive maps powered by MapLibre & OpenFreeMap (Ready!)", id: "check-maplibre" },
              { label: "UptimeRobot monitor keeping Render awake", id: "check-uptime" },
            ].map(({ label, id }) => (
              <li key={id} id={id} className="flex items-center gap-3">
                <span style={{ color: "#3d3222" }} aria-hidden="true">○</span>
                {label}
              </li>
            ))}
          </ul>
        </div>
      </motion.section>
    </main>
  );
}
