"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { directus, updateItem } from "@/lib/directus";
import type { MemoryCapsule } from "@/lib/directus";
import { useSound } from "@/contexts/sound-context";

export function CapsuleCard({ capsule, index }: { capsule: MemoryCapsule; index: number }) {
  const [isUnlocking, setIsUnlocking] = useState(false);
  const [isUnlocked, setIsUnlocked] = useState(capsule.is_unlocked);
  const { playPop } = useSound();

  const unlockDate = new Date(capsule.unlock_date);
  const now = new Date();
  const canUnlock = !isUnlocked && unlockDate <= now;

  async function handleUnlock() {
    if (!canUnlock || isUnlocking) return;
    setIsUnlocking(true);
    try {
      await directus.request(updateItem("memory_capsules", capsule.id, { is_unlocked: true }));
      setIsUnlocked(true);
      playPop();
      
      // Lazy load canvas-confetti
      const confetti = (await import("canvas-confetti")).default;
      const duration = 3 * 1000;
      const animationEnd = Date.now() + duration;
      const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 100 };

      const randomInRange = (min: number, max: number) => Math.random() * (max - min) + min;

      const interval: ReturnType<typeof setInterval> = setInterval(function () {
        const timeLeft = animationEnd - Date.now();

        if (timeLeft <= 0) {
          return clearInterval(interval);
        }

        const particleCount = 50 * (timeLeft / duration);
        confetti({
          ...defaults,
          particleCount,
          origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 },
          colors: ["#c8a96e", "#dba462", "#f0ebe6"],
        });
        confetti({
          ...defaults,
          particleCount,
          origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 },
          colors: ["#c8a96e", "#dba462", "#f0ebe6"],
        });
      }, 250);
    } catch {
      // Ignore
    } finally {
      setIsUnlocking(false);
    }
  }

  const formattedDate = unlockDate.toLocaleDateString("en-IN", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1, duration: 0.4 }}
      className="relative rounded-2xl p-6 overflow-hidden"
      style={{
        background: isUnlocked
          ? "rgba(45,36,25,0.4)"
          : "linear-gradient(135deg, rgba(45,36,25,0.8), rgba(26,20,16,0.9))",
        border: "1px solid rgba(200,169,110,0.15)",
        boxShadow: isUnlocked ? "none" : "0 8px 32px rgba(0,0,0,0.4)",
      }}
    >
      {/* Decorative seal/lock icon background */}
      <div
        className="absolute -top-10 -right-10 text-9xl opacity-5 pointer-events-none select-none"
        aria-hidden="true"
      >
        {isUnlocked ? "✨" : "🔒"}
      </div>

      <div className="relative z-10">
        <div className="flex items-start justify-between mb-8">
          <div>
            <h3
              className="text-xl mb-1"
              style={{
                fontFamily: "var(--font-playfair), serif",
                color: isUnlocked ? "#f0ebe6" : "#c0b0a2",
              }}
            >
              {capsule.title}
            </h3>
            <p
              className="text-xs"
              style={{ color: "#7a6650", fontFamily: "var(--font-inter), sans-serif" }}
            >
              {isUnlocked ? `Unlocked on ${formattedDate}` : `Unlocks on ${formattedDate}`}
            </p>
          </div>
          <div
            className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0"
            style={{
              background: isUnlocked ? "rgba(200,169,110,0.1)" : "rgba(192,77,51,0.15)",
              color: isUnlocked ? "#c8a96e" : "#e8917a",
            }}
          >
            {isUnlocked ? "🔓" : "🔒"}
          </div>
        </div>

        {/* Content preview if unlocked */}
        {isUnlocked ? (
          <div className="space-y-4">
            <p
              className="text-sm leading-relaxed"
              style={{ color: "#ddd3cb", fontFamily: "var(--font-inter), sans-serif" }}
            >
              This capsule has been opened! Memories stored inside are now revealed.
              <br/>
              <span className="text-xs text-[#7a6650] block mt-2">(Detailed memory view coming soon)</span>
            </p>
          </div>
        ) : (
          <div className="mt-auto">
            {canUnlock ? (
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleUnlock}
                disabled={isUnlocking}
                className="w-full py-3 rounded-xl text-sm font-semibold transition-all"
                style={{
                  background: "linear-gradient(135deg, #c8a96e, #dba462)",
                  color: "#1a1410",
                  fontFamily: "var(--font-inter), sans-serif",
                  boxShadow: "0 4px 16px rgba(200,169,110,0.3)",
                }}
              >
                {isUnlocking ? "Unlocking…" : "🔓 Break the seal"}
              </motion.button>
            ) : (
              <div
                className="w-full py-3 rounded-xl text-sm text-center font-medium"
                style={{
                  background: "rgba(26,20,16,0.6)",
                  border: "1px dashed rgba(200,169,110,0.2)",
                  color: "#5c4d37",
                  fontFamily: "var(--font-inter), sans-serif",
                }}
              >
                Sealed until {formattedDate}
              </div>
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
}
