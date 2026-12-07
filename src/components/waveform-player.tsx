"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { motion } from "framer-motion";
import { Mic } from "lucide-react";
import type WaveSurferType from "wavesurfer.js";

type WaveformPlayerProps = {
  /** Directus asset URL for the voice note */
  src: string;
  /** Optional label for accessibility */
  label?: string;
};

export function WaveformPlayer({ src, label = "Voice note" }: WaveformPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const wsRef = useRef<WaveSurferType | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    if (!containerRef.current) return;

    // Lazy-load wavesurfer (browser-only)
    let destroyed = false;
    import("wavesurfer.js").then(({ default: WaveSurfer }) => {
      if (destroyed || !containerRef.current) return;

      const ws = WaveSurfer.create({
        container: containerRef.current,
        waveColor: "rgba(156,136,120,0.5)",
        progressColor: "#c8a96e",
        cursorColor: "transparent",
        barWidth: 2,
        barGap: 1,
        barRadius: 3,
        height: 48,
        normalize: true,
        url: src,
      });

      wsRef.current = ws;

      ws.on("ready", () => {
        if (!destroyed) {
          setIsReady(true);
          setDuration(ws.getDuration());
        }
      });

      ws.on("audioprocess", (time) => {
        if (!destroyed) setCurrentTime(time);
      });

      ws.on("play", () => { if (!destroyed) setIsPlaying(true); });
      ws.on("pause", () => { if (!destroyed) setIsPlaying(false); });
      ws.on("finish", () => {
        if (!destroyed) {
          setIsPlaying(false);
          setCurrentTime(0);
        }
      });

      ws.on("error", () => {
        if (!destroyed) setLoadError(true);
      });
    }).catch(() => {
      if (!destroyed) setLoadError(true);
    });

    return () => {
      destroyed = true;
      wsRef.current?.destroy();
      wsRef.current = null;
    };
  }, [src]);

  const togglePlay = useCallback(() => {
    if (!wsRef.current) return;
    if (isPlaying) {
      wsRef.current.pause();
    } else {
      wsRef.current.play();
    }
  }, [isPlaying]);

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    return `${m}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  };

  if (loadError) {
    return (
      <div
        className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm"
        style={{
          background: "rgba(45,36,25,0.5)",
          color: "#5c4d37",
          fontFamily: "var(--font-inter), sans-serif",
        }}
        role="region"
        aria-label={label}
      >
        <Mic className="w-4 h-4 text-[#c8a96e]" aria-hidden="true" />
        <span>Voice note</span>
        <a
          href={src}
          target="_blank"
          rel="noopener noreferrer"
          className="underline ml-auto"
          style={{ color: "#c8a96e" }}
        >
          Download
        </a>
      </div>
    );
  }

  return (
    <div
      className="flex items-center gap-3 px-4 py-3 rounded-2xl"
      style={{
        background: "rgba(45,36,25,0.6)",
        border: "1px solid rgba(200,169,110,0.12)",
      }}
      role="region"
      aria-label={label}
    >
      {/* Play / Pause button */}
      <motion.button
        id={`play-${src.slice(-8)}`}
        whileTap={{ scale: 0.92 }}
        onClick={togglePlay}
        disabled={!isReady}
        aria-label={isPlaying ? "Pause voice note" : "Play voice note"}
        className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 transition-colors duration-200"
        style={{
          background: isReady
            ? "linear-gradient(135deg, #c8a96e, #dba462)"
            : "rgba(200,169,110,0.2)",
          color: "#1a1410",
          cursor: isReady ? "pointer" : "default",
        }}
      >
        {isReady ? (
          isPlaying ? (
            /* Pause icon */
            <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true">
              <rect x="2" y="1" width="4" height="12" rx="1" />
              <rect x="8" y="1" width="4" height="12" rx="1" />
            </svg>
          ) : (
            /* Play icon */
            <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true">
              <path d="M3 2l10 5-10 5V2z" />
            </svg>
          )
        ) : (
          <div
            className="w-4 h-4 rounded-full border-2 animate-spin"
            style={{ borderColor: "rgba(200,169,110,0.3)", borderTopColor: "#c8a96e" }}
          />
        )}
      </motion.button>

      {/* Waveform container */}
      <div className="flex-1 min-w-0 relative">
        <div ref={containerRef} className="w-full" aria-hidden="true" />
        {!isReady && !loadError && (
          <div className="absolute inset-0 skeleton rounded" aria-label="Loading waveform" />
        )}
      </div>

      {/* Time display */}
      <span
        className="text-xs flex-shrink-0 tabular-nums"
        style={{ color: "#9c8878", fontFamily: "var(--font-inter), sans-serif" }}
        aria-label={`${formatTime(currentTime)} of ${formatTime(duration)}`}
      >
        {isReady ? `${formatTime(currentTime)} / ${formatTime(duration)}` : "—:——"}
      </span>
    </div>
  );
}
