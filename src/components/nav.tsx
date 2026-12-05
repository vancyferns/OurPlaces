"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/contexts/auth-context";
import { useSound } from "@/contexts/sound-context";
import { getAssetUrl } from "@/lib/directus";

type NavLink = {
  href: string;
  label: string;
  icon: string;
};

const NAV_LINKS: NavLink[] = [
  { href: "/timeline", label: "Timeline", icon: "📸" },
  { href: "/map",      label: "Map",      icon: "🗺️" },
  { href: "/capsules", label: "Capsules", icon: "📦" },
  { href: "/future",   label: "Future",   icon: "✉️" },
  { href: "/friends",  label: "Friends",  icon: "👥" },
];

export function Nav() {
  const { isAuthenticated, isLoading, user, logout } = useAuth();
  const { playClick } = useSound();
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === "Escape") setMenuOpen(false);
    }
    if (menuOpen) {
      document.addEventListener("mousedown", handleOutside);
      document.addEventListener("keydown", handleEsc);
    }
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [menuOpen]);

  // Don't show nav on auth pages or while loading auth state
  if (isLoading || !isAuthenticated) return null;

  const isMemoryThreadView =
    pathname.startsWith("/memory/") && pathname !== "/memory/new";

  const avatarUrl = user?.avatar ? getAssetUrl(user.avatar) : null;
  const displayName = user?.first_name ?? user?.email?.split("@")[0] ?? "You";

  async function handleLogout() {
    setMenuOpen(false);
    playClick();
    await logout();
    router.push("/login");
  }

  return (
    <>
      <header className="sticky top-0 z-50 w-full">
        {/* Compact frosted bar */}
        <div
          className="mx-auto flex items-center justify-between gap-4 md:gap-8 px-4 sm:px-6 h-[52px] md:h-[57px]"
          style={{
            background: "rgba(26,20,16,0.88)",
            backdropFilter: "blur(20px)",
            WebkitBackdropFilter: "blur(20px)",
            borderBottom: "1px solid rgba(200,169,110,0.12)",
          }}
        >
          {/* Zone 1: Single-line Brand Wordmark */}
          <Link
            href="/"
            className="flex items-center gap-2 group whitespace-nowrap shrink-0 min-h-[44px]"
            onClick={playClick}
          >
            <span className="text-lg" aria-hidden="true">📷</span>
            <span
              className="font-serif text-lg sm:text-xl text-[#f0ebe6] group-hover:text-[#c8a96e] transition-colors duration-200 whitespace-nowrap"
              style={{ fontFamily: "var(--font-playfair), serif" }}
            >
              Our Places
            </span>
          </Link>

          {/* Zone 2: Desktop nav links */}
          <nav className="hidden md:flex items-center gap-6" aria-label="Main navigation">
            {NAV_LINKS.map(({ href, label }) => {
              const isActive = pathname.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={playClick}
                  className="relative py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150"
                  style={{
                    color: isActive ? "#f0ebe6" : "#9c8878",
                    fontFamily: "var(--font-inter), sans-serif",
                  }}
                  aria-current={isActive ? "page" : undefined}
                >
                  {label}
                  {isActive && (
                    <motion.span
                      layoutId="nav-active-underline"
                      className="absolute left-0 right-0 -bottom-0.5 h-0.5 rounded-full"
                      style={{ background: "#c8a96e" }}
                      transition={{ duration: 0.2 }}
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Zone 3: Primary CTA + User Menu */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <Link
              href="/memory/new"
              onClick={playClick}
              id="create-memory-btn"
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 transition-transform duration-150 active:scale-[0.97]"
              style={{
                background: "linear-gradient(135deg, #c8a96e, #dba462)",
                color: "#1a1410",
                fontFamily: "var(--font-inter), sans-serif",
              }}
            >
              <span aria-hidden="true">+</span> Add Memory
            </Link>

            {/* Avatar dropdown */}
            <div ref={menuRef} className="relative">
              <button
                id="avatar-menu-btn"
                type="button"
                onClick={() => {
                  playClick();
                  setMenuOpen((v) => !v);
                }}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full"
                aria-label="User menu"
                aria-expanded={menuOpen}
              >
                <span
                  className="w-9 h-9 rounded-full overflow-hidden border-2 transition-colors duration-200 flex items-center justify-center"
                  style={{ borderColor: menuOpen ? "#c8a96e" : "rgba(200,169,110,0.35)" }}
                >
                  {avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={avatarUrl} alt={displayName} className="w-full h-full object-cover" />
                  ) : (
                    <span
                      className="w-full h-full flex items-center justify-center text-sm font-semibold"
                      style={{ background: "rgba(200,169,110,0.2)", color: "#c8a96e" }}
                    >
                      {displayName.charAt(0).toUpperCase()}
                    </span>
                  )}
                </span>
              </button>

              <AnimatePresence>
                {menuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.96 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 mt-1 w-56 rounded-2xl py-2 z-50"
                    style={{
                      background: "rgba(38,30,21,0.98)",
                      backdropFilter: "blur(20px)",
                      border: "1px solid rgba(200,169,110,0.2)",
                      boxShadow: "0 12px 36px rgba(0,0,0,0.5)",
                    }}
                    role="menu"
                    aria-label="User menu options"
                  >
                    <div
                      className="px-4 py-2.5 border-b mb-1"
                      style={{ borderColor: "rgba(200,169,110,0.14)" }}
                    >
                      <p
                        className="text-xs"
                        style={{ color: "#9c8878", fontFamily: "var(--font-inter), sans-serif" }}
                      >
                        Signed in as
                      </p>
                      <p
                        className="text-sm font-medium truncate"
                        style={{ color: "#f0ebe6", fontFamily: "var(--font-inter), sans-serif" }}
                      >
                        {displayName}
                      </p>
                    </div>

                    <Link
                      href="/settings"
                      onClick={() => {
                        playClick();
                        setMenuOpen(false);
                      }}
                      className="flex items-center gap-2.5 w-full text-left px-4 min-h-[44px] text-sm transition-colors duration-150 hover:bg-[rgba(200,169,110,0.1)]"
                      style={{ color: "#c8a96e", fontFamily: "var(--font-inter), sans-serif" }}
                      role="menuitem"
                    >
                      <span aria-hidden="true">☁️</span> Cloud Storage
                    </Link>

                    <Link
                      href="/future"
                      onClick={() => {
                        playClick();
                        setMenuOpen(false);
                      }}
                      className="flex md:hidden items-center gap-2.5 w-full text-left px-4 min-h-[44px] text-sm transition-colors duration-150 hover:bg-[rgba(200,169,110,0.1)]"
                      style={{ color: "#c0b0a2", fontFamily: "var(--font-inter), sans-serif" }}
                      role="menuitem"
                    >
                      <span aria-hidden="true">✉️</span> Future Messages
                    </Link>

                    <Link
                      href="/friends"
                      onClick={() => {
                        playClick();
                        setMenuOpen(false);
                      }}
                      className="flex items-center gap-2.5 w-full text-left px-4 min-h-[44px] text-sm transition-colors duration-150 hover:bg-[rgba(200,169,110,0.1)]"
                      style={{ color: "#c0b0a2", fontFamily: "var(--font-inter), sans-serif" }}
                      role="menuitem"
                    >
                      <span aria-hidden="true">👥</span> Friends Circle
                    </Link>

                    <div className="my-1 border-t" style={{ borderColor: "rgba(200,169,110,0.1)" }} />

                    <button
                      id="logout-btn"
                      type="button"
                      onClick={handleLogout}
                      className="flex items-center w-full text-left px-4 min-h-[44px] text-sm transition-colors duration-150 hover:bg-[rgba(200,169,110,0.1)]"
                      style={{ color: "#e8917a", fontFamily: "var(--font-inter), sans-serif" }}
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
      </header>

      {/* Mobile bottom thumb-zone tab bar (hidden on memory detail so thread composer has full bottom bar) */}
      {!isMemoryThreadView && (
        <nav
          className="fixed bottom-0 left-0 right-0 md:hidden grid grid-cols-5 items-center px-1 pt-1.5 pb-[max(0.45rem,env(safe-area-inset-bottom))] z-40"
          style={{
            background: "rgba(22,17,13,0.94)",
            backdropFilter: "blur(20px)",
            WebkitBackdropFilter: "blur(20px)",
            borderTop: "1px solid rgba(200,169,110,0.14)",
          }}
          aria-label="Mobile navigation"
        >
          {[
            { href: "/timeline", label: "Timeline", icon: "📸" },
            { href: "/map", label: "Map", icon: "🗺️" },
          ].map(({ href, label, icon }) => {
            const isActive = pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                onClick={playClick}
                className="flex flex-col items-center justify-center min-h-[46px] gap-0.5 rounded-xl transition-colors active:scale-95"
                style={{ color: isActive ? "#c8a96e" : "#8e7b68" }}
                aria-current={isActive ? "page" : undefined}
              >
                <span className="text-lg leading-none" aria-hidden="true">{icon}</span>
                <span className="text-[11px] font-medium tracking-tight">{label}</span>
              </Link>
            );
          })}

          {/* Primary Thumb-Zone Center Add CTA */}
          <Link
            href="/memory/new"
            onClick={playClick}
            aria-label="Add Memory"
            className="flex flex-col items-center justify-center min-h-[46px] active:scale-95 transition-transform"
          >
            <span
              className="w-11 h-9 rounded-xl flex items-center justify-center text-lg font-bold shadow-md"
              style={{
                background: "linear-gradient(135deg, #c8a96e, #dba462)",
                color: "#1a1410",
                boxShadow: "0 4px 14px rgba(200,169,110,0.28)",
              }}
              aria-hidden="true"
            >
              +
            </span>
          </Link>

          {[
            { href: "/capsules", label: "Capsules", icon: "📦" },
            { href: "/friends", label: "Friends", icon: "👥" },
          ].map(({ href, label, icon }) => {
            const isActive = pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                onClick={playClick}
                className="flex flex-col items-center justify-center min-h-[46px] gap-0.5 rounded-xl transition-colors active:scale-95"
                style={{ color: isActive ? "#c8a96e" : "#8e7b68" }}
                aria-current={isActive ? "page" : undefined}
              >
                <span className="text-lg leading-none" aria-hidden="true">{icon}</span>
                <span className="text-[11px] font-medium tracking-tight">{label}</span>
              </Link>
            );
          })}
        </nav>
      )}
    </>
  );
}
