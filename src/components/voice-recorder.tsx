"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";

type VoiceRecorderProps = {
  /** Called with the recorded audio Blob when recording stops */
  onRecorded: (blob: Blob) => void;
};

type RecordingState = "idle" | "recording" | "done";

export function VoiceRecorder({ onRecorded }: VoiceRecorderProps) {
  const [state, setState] = useState<RecordingState>("idle");
  const [elapsed, setElapsed] = useState(0); // seconds
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Max 3 minutes
  const MAX_SECONDS = 180;

  useEffect(() => {
    return () => {
      stopEverything();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function stopEverything() {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }

  const startRecording = useCallback(async () => {
    setError(null);
    setPreviewUrl(null);
    chunksRef.current = [];

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : "audio/webm";

      const recorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mimeType });
        const url = URL.createObjectURL(blob);
        setPreviewUrl(url);
        onRecorded(blob);
        stopEverything();
      };

      recorder.start(250); // collect chunks every 250ms
      setState("recording");
      setElapsed(0);

      timerRef.current = setInterval(() => {
        setElapsed((t) => {
          if (t + 1 >= MAX_SECONDS) {
            stopRecording();
            return MAX_SECONDS;
          }
          return t + 1;
        });
      }, 1000);
    } catch {
      setError("Microphone access denied. Please allow mic permissions.");
    }
  }, [onRecorded]);

  const stopRecording = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    mediaRecorderRef.current?.stop();
    setState("done");
  }, []);

  const discard = useCallback(() => {
    stopEverything();
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setState("idle");
    setElapsed(0);
    chunksRef.current = [];
  }, [previewUrl]);

  const formatTime = (s: number) =>
    `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

  const progress = elapsed / MAX_SECONDS;

  return (
    <div
      className="rounded-2xl p-4"
      style={{
        background: "rgba(45,36,25,0.5)",
        border: "1px solid rgba(200,169,110,0.12)",
      }}
      role="region"
      aria-label="Voice recorder"
    >
      {/* Error */}
      {error && (
        <p
          className="text-xs mb-3 px-3 py-2 rounded-lg"
          style={{
            background: "rgba(192,77,51,0.1)",
            color: "#e8917a",
            fontFamily: "var(--font-inter), sans-serif",
          }}
          role="alert"
        >
          {error}
        </p>
      )}

      {/* Idle state */}
      <AnimatePresence mode="wait">
        {state === "idle" && (
          <motion.div
            key="idle"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center gap-3 py-2"
          >
            <motion.button
              id="start-recording-btn"
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.94 }}
              onClick={startRecording}
              className="w-16 h-16 rounded-full flex items-center justify-center text-2xl"
              style={{
                background: "linear-gradient(135deg, #c8a96e, #dba462)",
                boxShadow: "0 4px 20px rgba(200,169,110,0.3)",
              }}
              aria-label="Start recording"
            >
              🎙️
            </motion.button>
            <p
              className="text-xs"
              style={{ color: "#7a6650", fontFamily: "var(--font-inter), sans-serif" }}
            >
              Tap to record a voice note
            </p>
          </motion.div>
        )}

        {/* Recording state */}
        {state === "recording" && (
          <motion.div
            key="recording"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center gap-3 py-2"
          >
            {/* Pulsing mic */}
            <div className="relative">
              <motion.div
                className="absolute inset-0 rounded-full"
                animate={{ scale: [1, 1.4, 1], opacity: [0.4, 0, 0.4] }}
                transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
                style={{ background: "rgba(192,77,51,0.4)" }}
              />
              <div
                className="relative w-16 h-16 rounded-full flex items-center justify-center text-2xl"
                style={{ background: "#8b3a2f" }}
              >
                🎙️
              </div>
            </div>

            {/* Timer */}
            <p
              className="text-lg tabular-nums font-medium"
              style={{ color: "#f0ebe6", fontFamily: "var(--font-inter), sans-serif" }}
              aria-live="polite"
              aria-label={`Recording time: ${formatTime(elapsed)}`}
            >
              {formatTime(elapsed)}
            </p>

            {/* Progress bar */}
            <div
              className="w-full h-1 rounded-full overflow-hidden"
              style={{ background: "rgba(200,169,110,0.1)" }}
              aria-hidden="true"
            >
              <motion.div
                className="h-full rounded-full"
                style={{ background: "#d96b52" }}
                animate={{ width: `${progress * 100}%` }}
              />
            </div>

            {/* Stop button */}
            <button
              id="stop-recording-btn"
              onClick={stopRecording}
              className="px-5 py-2 rounded-full text-sm font-medium"
              style={{
                background: "rgba(192,77,51,0.2)",
                border: "1px solid rgba(192,77,51,0.4)",
                color: "#e8917a",
                fontFamily: "var(--font-inter), sans-serif",
              }}
              aria-label="Stop recording"
            >
              ■ Stop
            </button>
          </motion.div>
        )}

        {/* Done state */}
        {state === "done" && (
          <motion.div
            key="done"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="space-y-3"
          >
            <div className="flex items-center gap-3">
              <span className="text-2xl" aria-hidden="true">✅</span>
              <div>
                <p
                  className="text-sm font-medium"
                  style={{ color: "#c0b0a2", fontFamily: "var(--font-inter), sans-serif" }}
                >
                  Recording captured
                </p>
                <p
                  className="text-xs"
                  style={{ color: "#7a6650", fontFamily: "var(--font-inter), sans-serif" }}
                >
                  {formatTime(elapsed)} · will upload when you post
                </p>
              </div>
            </div>

            {/* Audio preview */}
            {previewUrl && (
              <audio
                controls
                src={previewUrl}
                className="w-full h-8 rounded-lg"
                aria-label="Recording preview"
                style={{ colorScheme: "dark" }}
              />
            )}

            <button
              id="discard-recording-btn"
              type="button"
              onClick={discard}
              className="text-xs underline"
              style={{ color: "#5c4d37", fontFamily: "var(--font-inter), sans-serif" }}
            >
              Discard and re-record
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
