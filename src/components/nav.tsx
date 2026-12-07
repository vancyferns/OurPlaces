"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect, useRef } from "react";
import {
  Film,
  Home,
  MapPin,
  Users,
  Cloud,
  Plus,
  LogOut,
} from "lucide-react";
import { useAuth } from "@/contexts/auth-context";
import { useSound } from "@/contexts/sound-context";
import { getAssetUrl } from "@/lib/directus";
import { KeepslyLogo } from "@/components/keepsly-logo";

const NAV_LINKS = [
  { href: "/timeline", label: "Feed" },
  { href: "/map", label: "Map" },
  { href: "/friends", label: "Circle" },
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
        <div
          className="mx-auto flex items-center justify-between gap-4 md:gap-8 px-3.5 sm:px-6 h-[50px] md:h-[58px]"
          style={{
            background: "rgba(19,14,11,0.92)",
            backdropFilter: "blur(20px)",
            WebkitBackdropFilter: "blur(20px)",
            borderBottom: "1px solid rgba(242,169,59,0.14)",
          }}
        >
          {/* Zone 1: Brand Emblem & Wordmark */}
          <Link
            href="/"
            className="flex items-center group whitespace-nowrap shrink-0 min-h-[44px]"
            onClick={playClick}
          >
            <KeepslyLogo
              size={28}
              wordmarkClassName="text-lg sm:text-xl font-bold text-[#F7F1E8] group-hover:text-[#F2A93B] transition-colors"
            />
          </Link>

          {/* Zone 2: Desktop Navigation */}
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
                    color: isActive ? "#F7F1E8" : "#B3A293",
                  }}
                  aria-current={isActive ? "page" : undefined}
                >
                  {label}
                  {isActive && (
                    <motion.span
                      layoutId="nav-active-underline"
                      className="absolute left-0 right-0 -bottom-0.5 h-0.5 rounded-full"
                      style={{ background: "#F2A93B" }}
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
                background: "linear-gradient(135deg, #F2A93B, #E85D3F)",
                color: "#130E0B",
              }}
            >
              <Plus className="w-4 h-4" strokeWidth={2.5} aria-hidden="true" />
              New Gallery
            </Link>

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
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-full overflow-hidden border-2 transition-colors duration-200 flex items-center justify-center"
                  style={{ borderColor: menuOpen ? "#F2A93B" : "rgba(242,169,59,0.42)" }}
                >
                  {avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={avatarUrl}
                      alt={displayName}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span
                      className="w-full h-full flex items-center justify-center text-xs sm:text-sm font-semibold"
                      style={{ background: "rgba(242,169,59,0.18)", color: "#F2A93B" }}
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
                    className="absolute right-0 mt-1 w-60 rounded-2xl py-2 z-50"
                    style={{
                      background: "rgba(34,25,19,0.98)",
                      backdropFilter: "blur(20px)",
                      border: "1px solid rgba(242,169,59,0.22)",
                      boxShadow: "0 12px 36px rgba(0,0,0,0.55)",
                    }}
                    role="menu"
                    aria-label="User menu options"
                  >
                    <div
                      className="px-4 py-2.5 border-b mb-1"
                      style={{ borderColor: "rgba(242,169,59,0.14)" }}
                    >
                      <p className="text-[11px] text-[#857263]">Signed in as</p>
                      <p className="text-sm font-semibold truncate text-[#F7F1E8]">
                        {displayName}
                      </p>
                    </div>

                    <Link
                      href="/settings"
                      onClick={() => {
                        playClick();
                        setMenuOpen(false);
                      }}
                      className="flex items-center gap-3 w-full text-left px-4 min-h-[44px] text-sm text-[#F2A93B] transition-colors duration-150 hover:bg-[rgba(242,169,59,0.1)]"
                      role="menuitem"
                    >
                      <Cloud className="w-4 h-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                      <span>Cloud Storage</span>
                    </Link>

                    <Link
                      href="/friends"
                      onClick={() => {
                        playClick();
                        setMenuOpen(false);
                      }}
                      className="flex items-center gap-3 w-full text-left px-4 min-h-[44px] text-sm text-[#F7F1E8] transition-colors duration-150 hover:bg-[rgba(242,169,59,0.1)]"
                      role="menuitem"
                    >
                      <Users className="w-4 h-4 shrink-0 text-[#B3A293]" strokeWidth={2} aria-hidden="true" />
                      <span>Friends Circle</span>
                    </Link>

                    <div className="my-1 border-t" style={{ borderColor: "rgba(242,169,59,0.12)" }} />

                    <button
                      id="logout-btn"
                      type="button"
                      onClick={handleLogout}
                      className="flex items-center gap-3 w-full text-left px-4 min-h-[44px] text-sm text-[#E85D3F] transition-colors duration-150 hover:bg-[rgba(232,93,63,0.1)]"
                      role="menuitem"
                    >
                      <LogOut className="w-4 h-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                      <span>Sign out</span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile bottom thumb-zone tab bar */}
      {!isMemoryThreadView && (
        <nav
          className="fixed bottom-0 left-0 right-0 md:hidden grid grid-cols-5 items-center px-1.5 pt-1 pb-[max(0.35rem,env(safe-area-inset-bottom))] z-40"
          style={{
            background: "rgba(19,14,11,0.96)",
            backdropFilter: "blur(20px)",
            WebkitBackdropFilter: "blur(20px)",
            borderTop: "1px solid rgba(242,169,59,0.14)",
          }}
          aria-label="Mobile navigation"
        >
          {[
            { href: "/", label: "Home", Icon: Home, exact: true },
            { href: "/timeline", label: "Feed", Icon: Film, exact: false },
          ].map(({ href, label, Icon, exact }) => {
            const isActive = exact ? pathname === href : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                onClick={playClick}
                className="relative flex flex-col items-center justify-center min-h-[48px] gap-1 rounded-xl transition-colors active:scale-95"
                style={{ color: isActive ? "#F2A93B" : "#857263" }}
                aria-current={isActive ? "page" : undefined}
              >
                <Icon className="w-5 h-5" strokeWidth={isActive ? 2.3 : 1.85} aria-hidden="true" />
                <span className="text-[11px] font-medium tracking-tight leading-none">{label}</span>
              </Link>
            );
          })}

          {/* Primary Thumb-Zone Center Add CTA */}
          <Link
            href="/memory/new"
            onClick={playClick}
            aria-label="New Gallery"
            className="flex flex-col items-center justify-center min-h-[48px] active:scale-95 transition-transform"
          >
            <span
              className="w-12 h-9 rounded-xl flex items-center justify-center shadow-md"
              style={{
                background: "linear-gradient(135deg, #F2A93B, #E85D3F)",
                color: "#130E0B",
                boxShadow: "0 4px 14px rgba(242,169,59,0.28)",
              }}
              aria-hidden="true"
            >
              <Plus className="w-5 h-5" strokeWidth={2.6} />
            </span>
          </Link>

          {[
            { href: "/map", label: "Map", Icon: MapPin },
            { href: "/friends", label: "Circle", Icon: Users },
          ].map(({ href, label, Icon }) => {
            const isActive = pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                onClick={playClick}
                className="relative flex flex-col items-center justify-center min-h-[48px] gap-1 rounded-xl transition-colors active:scale-95"
                style={{ color: isActive ? "#F2A93B" : "#857263" }}
                aria-current={isActive ? "page" : undefined}
              >
                <Icon className="w-5 h-5" strokeWidth={isActive ? 2.3 : 1.85} aria-hidden="true" />
                <span className="text-[11px] font-medium tracking-tight leading-none">{label}</span>
              </Link>
            );
          })}
        </nav>
      )}
    </>
  );
}
