"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";
import { useAuth } from "@/contexts/auth-context";
import { useSound } from "@/contexts/sound-context";
import { getAssetUrl } from "@/lib/directus";

type NavLink = {
  href: string;
  label: string;
  icon: string;
};

const NAV_LINKS: NavLink[] = [
  { href: "/map",      label: "Map",      icon: "🗺️" },
  { href: "/timeline", label: "Timeline", icon: "📸" },
  { href: "/capsules", label: "Capsules", icon: "📦" },
  { href: "/future",   label: "Future",   icon: "✉️" },
];

export function Nav() {
  const { isAuthenticated, isLoading, user, logout } = useAuth();
  const { playClick } = useSound();
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);

  // Don't show nav on auth pages or while loading auth state
  if (isLoading || !isAuthenticated) return null;

  const avatarUrl = user?.avatar
    ? getAssetUrl(user.avatar)
    : null;

  const displayName = user?.first_name ?? user?.email?.split("@")[0] ?? "You";

  async function handleLogout() {
    setMenuOpen(false);
    playClick();
    await logout();
    router.push("/login");
  }

  return (
    <motion.header
      initial={{ y: -60, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className="sticky top-0 z-50 w-full"
    >
      {/* Frosted glass bar */}
      <div
        className="mx-auto flex items-center justify-between px-6 py-3"
        style={{
          background: "rgba(26,20,16,0.82)",
          backdropFilter: "blur(24px)",
          WebkitBackdropFilter: "blur(24px)",
          borderBottom: "1px solid rgba(200,169,110,0.12)",
        }}
      >
        {/* Brand */}
        <Link href="/" className="flex items-center gap-2 group" onClick={playClick}>
          <span className="text-xl" aria-hidden="true">📷</span>
          <span
            className="font-serif text-xl text-[#f0ebe6] group-hover:text-[#c8a96e] transition-colors duration-200"
            style={{ fontFamily: "var(--font-playfair), serif" }}
          >
            Our Places
          </span>
        </Link>

        {/* Desktop nav links */}
        <nav className="hidden md:flex items-center gap-1" aria-label="Main navigation">
          {NAV_LINKS.map(({ href, label, icon }) => {
            const isActive = pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                onClick={playClick}
                className="relative flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-sans transition-colors duration-200"
                style={{
                  color: isActive ? "#f0ebe6" : "#9c8878",
                  fontFamily: "var(--font-inter), sans-serif",
                }}
                aria-current={isActive ? "page" : undefined}
              >
                <span aria-hidden="true">{icon}</span>
                {label}
                {isActive && (
                  <motion.div
                    layoutId="nav-active-pill"
                    className="absolute inset-0 rounded-lg"
                    style={{ background: "rgba(200,169,110,0.12)" }}
                    transition={{ type: "spring", duration: 0.4 }}
                  />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Right: Create button + Avatar */}
        <div className="flex items-center gap-3">
          <Link
            href="/memory/new"
            onClick={playClick}
            id="create-memory-btn"
            className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-200 hover:-translate-y-px"
            style={{
              background: "linear-gradient(135deg, #c8a96e, #dba462)",
              color: "#1a1410",
              fontFamily: "var(--font-inter), sans-serif",
            }}
          >
            <span aria-hidden="true">+</span> Memory
          </Link>

          {/* Avatar dropdown */}
          <div className="relative">
            <button
              id="avatar-menu-btn"
              onClick={() => { playClick(); setMenuOpen((v) => !v); }}
              className="w-9 h-9 rounded-full overflow-hidden border-2 transition-colors duration-200 flex items-center justify-center"
              style={{ borderColor: menuOpen ? "#c8a96e" : "rgba(200,169,110,0.3)" }}
              aria-label="User menu"
              aria-expanded={menuOpen}
            >
              {avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={avatarUrl} alt={displayName} className="w-full h-full object-cover" />
              ) : (
                <div
                  className="w-full h-full flex items-center justify-center text-sm font-semibold"
                  style={{ background: "rgba(200,169,110,0.2)", color: "#c8a96e" }}
                >
                  {displayName.charAt(0).toUpperCase()}
                </div>
              )}
            </button>

            <AnimatePresence>
              {menuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.95 }}
                  transition={{ duration: 0.15 }}
                  className="absolute right-0 mt-2 w-52 rounded-xl py-2 z-50"
                  style={{
                    background: "rgba(45,36,25,0.95)",
                    backdropFilter: "blur(20px)",
                    border: "1px solid rgba(200,169,110,0.2)",
                    boxShadow: "0 8px 32px rgba(0,0,0,0.4)",
                  }}
                  role="menu"
                  aria-label="User menu options"
                >
                  <div className="px-4 py-2 border-b mb-1" style={{ borderColor: "rgba(200,169,110,0.15)" }}>
                    <p className="text-xs" style={{ color: "#9c8878", fontFamily: "var(--font-inter), sans-serif" }}>
                      Signed in as
                    </p>
                    <p className="text-sm font-medium truncate" style={{ color: "#f0ebe6", fontFamily: "var(--font-inter), sans-serif" }}>
                      {displayName}
                    </p>
                  </div>
                  <button
                    id="logout-btn"
                    onClick={handleLogout}
                    className="w-full text-left px-4 py-2 text-sm transition-colors duration-150"
                    style={{
                      color: "#c0b0a2",
                      fontFamily: "var(--font-inter), sans-serif",
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = "rgba(200,169,110,0.1)";
                      e.currentTarget.style.color = "#f0ebe6";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = "transparent";
                      e.currentTarget.style.color = "#c0b0a2";
                    }}
                    role="menuitem"
                  >
                    Sign out
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Mobile bottom nav */}
      <nav
        className="fixed bottom-0 left-0 right-0 md:hidden flex items-center justify-around py-3 px-2 z-40"
        style={{
          background: "rgba(26,20,16,0.92)",
          backdropFilter: "blur(20px)",
          borderTop: "1px solid rgba(200,169,110,0.12)",
        }}
        aria-label="Mobile navigation"
      >
        {NAV_LINKS.map(({ href, label, icon }) => {
          const isActive = pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              onClick={playClick}
              className="flex flex-col items-center gap-1 px-3 py-1 rounded-lg"
              style={{ color: isActive ? "#c8a96e" : "#7a6650" }}
              aria-current={isActive ? "page" : undefined}
            >
              <span className="text-xl" aria-hidden="true">{icon}</span>
              <span className="text-xs" style={{ fontFamily: "var(--font-inter), sans-serif" }}>{label}</span>
            </Link>
          );
        })}
        <Link
          href="/memory/new"
          className="flex flex-col items-center gap-1 px-3 py-1 rounded-lg"
          style={{ color: "#c8a96e" }}
        >
          <span className="text-xl" aria-hidden="true">✚</span>
          <span className="text-xs" style={{ fontFamily: "var(--font-inter), sans-serif" }}>Add</span>
        </Link>
      </nav>
    </motion.header>
  );
}
