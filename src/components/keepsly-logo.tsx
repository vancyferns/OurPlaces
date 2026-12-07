"use client";

import {
  Plane,
  Sun,
  Cake,
  BookOpen,
  GraduationCap,
  Sparkles,
  Camera,
} from "lucide-react";

export function KeepslyMark({ size = 32 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <defs>
        <linearGradient id="keepsly-emblem-grad" x1="2" y1="2" x2="34" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F2A93B" />
          <stop offset="100%" stopColor="#E85D3F" />
        </linearGradient>
      </defs>
      <rect x="1.5" y="1.5" width="33" height="33" rx="9.5" fill="url(#keepsly-emblem-grad)" />
      {/* Precision film viewfinder frame */}
      <rect
        x="7.5"
        y="9.5"
        width="21"
        height="17"
        rx="4"
        stroke="#130E0B"
        strokeWidth="2.1"
      />
      {/* Aperture ring */}
      <circle cx="18" cy="18" r="4.6" stroke="#130E0B" strokeWidth="2.1" />
      <circle cx="18" cy="18" r="1.5" fill="#130E0B" />
      {/* Top-right shutter indicator */}
      <circle cx="24.5" cy="13" r="1.15" fill="#130E0B" />
    </svg>
  );
}

export function KeepslyLogo({
  size = 28,
  showWordmark = true,
  wordmarkClassName = "text-lg sm:text-xl font-bold text-[#F7F1E8]",
}: {
  size?: number;
  showWordmark?: boolean;
  wordmarkClassName?: string;
}) {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <KeepslyMark size={size} />
      {showWordmark && (
        <span
          className={wordmarkClassName}
          style={{ fontFamily: "var(--font-playfair), serif" }}
        >
          Keepsly
        </span>
      )}
    </span>
  );
}

export function CategoryIcon({
  category,
  className = "w-3.5 h-3.5",
}: {
  category?: string | null;
  className?: string;
}) {
  switch (category) {
    case "all":
      return <Sparkles className={className} strokeWidth={2} aria-hidden="true" />;
    case "travel":
      return <Plane className={className} strokeWidth={2} aria-hidden="true" />;
    case "everyday":
      return <Sun className={className} strokeWidth={2} aria-hidden="true" />;
    case "birthday":
      return <Cake className={className} strokeWidth={2} aria-hidden="true" />;
    case "school":
      return <BookOpen className={className} strokeWidth={2} aria-hidden="true" />;
    case "university":
      return <GraduationCap className={className} strokeWidth={2} aria-hidden="true" />;
    default:
      return <Camera className={className} strokeWidth={2} aria-hidden="true" />;
  }
}
