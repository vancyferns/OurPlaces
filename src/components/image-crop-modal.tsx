"use client";

/**
 * ImageCropModal
 * Opens a full-screen crop dialog using react-easy-crop.
 * Produces a cropped Blob that can be uploaded directly to Directus.
 */

import { useState, useCallback } from "react";
import Cropper from "react-easy-crop";
import { Scissors } from "lucide-react";

type Area = { x: number; y: number; width: number; height: number };

type Props = {
  src: string;         // object URL of the raw uploaded image
  aspect?: number;     // default 4/3
  onDone: (blob: Blob) => void;
  onCancel: () => void;
};

/** Draw the cropped area onto a canvas and return a Blob. */
async function getCroppedBlob(
  imageSrc: string,
  pixelCrop: Area,
  outputType = "image/jpeg",
  quality = 0.92
): Promise<Blob> {
  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = imageSrc;
  });

  const canvas = document.createElement("canvas");
  canvas.width = pixelCrop.width;
  canvas.height = pixelCrop.height;
  const ctx = canvas.getContext("2d")!;

  ctx.drawImage(
    image,
    pixelCrop.x,
    pixelCrop.y,
    pixelCrop.width,
    pixelCrop.height,
    0,
    0,
    pixelCrop.width,
    pixelCrop.height
  );

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Canvas toBlob failed"))),
      outputType,
      quality
    );
  });
}

export function ImageCropModal({ src, aspect = 4 / 3, onDone, onCancel }: Props) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const onCropComplete = useCallback((_: Area, pixels: Area) => {
    setCroppedAreaPixels(pixels);
  }, []);

  async function handleConfirm() {
    if (!croppedAreaPixels) return;
    setIsProcessing(true);
    try {
      const blob = await getCroppedBlob(src, croppedAreaPixels);
      onDone(blob);
    } finally {
      setIsProcessing(false);
    }
  }

  return (
    /* Backdrop */
    <div
      className="fixed inset-0 z-[9999] flex flex-col"
      style={{ background: "rgba(10,8,5,0.96)", backdropFilter: "blur(8px)" }}
      role="dialog"
      aria-modal="true"
      aria-label="Crop your photo"
    >
      {/* Header */}
      <div
        className="flex items-center justify-between px-5 py-4 flex-shrink-0"
        style={{ borderBottom: "1px solid rgba(200,169,110,0.12)" }}
      >
        <h2
          style={{
            fontFamily: "var(--font-playfair), serif",
            color: "#f0ebe6",
            fontSize: "1.1rem",
          }}
        >
          Crop Photo
        </h2>
        <button
          onClick={onCancel}
          className="text-sm px-3 py-1.5 rounded-lg transition-colors"
          style={{
            color: "#7a6650",
            fontFamily: "var(--font-inter), sans-serif",
            background: "rgba(255,255,255,0.04)",
          }}
          onMouseEnter={(e) => (e.currentTarget.style.color = "#c0b0a2")}
          onMouseLeave={(e) => (e.currentTarget.style.color = "#7a6650")}
        >
          Cancel
        </button>
      </div>

      {/* Crop area */}
      <div className="relative flex-1">
        <Cropper
          image={src}
          crop={crop}
          zoom={zoom}
          aspect={aspect}
          onCropChange={setCrop}
          onZoomChange={setZoom}
          onCropComplete={onCropComplete}
          style={{
            containerStyle: { background: "transparent" },
            cropAreaStyle: {
              border: "2px solid #c8a96e",
              boxShadow: "0 0 0 9999px rgba(10,8,5,0.65)",
            },
          }}
        />
      </div>

      {/* Zoom slider */}
      <div
        className="px-6 py-4 flex-shrink-0 space-y-4"
        style={{ borderTop: "1px solid rgba(200,169,110,0.1)" }}
      >
        <div className="flex items-center gap-4">
          <span className="text-xs" style={{ color: "#5c4d37", fontFamily: "var(--font-inter), sans-serif" }}>
            Zoom
          </span>
          <input
            type="range"
            min={1}
            max={3}
            step={0.01}
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            className="flex-1 accent-[#c8a96e]"
            aria-label="Zoom"
          />
          <span className="text-xs w-8 text-right" style={{ color: "#7a6650", fontFamily: "var(--font-inter), sans-serif" }}>
            {zoom.toFixed(1)}×
          </span>
        </div>

        <button
          type="button"
          onClick={handleConfirm}
          disabled={isProcessing}
          id="crop-confirm-btn"
          className="w-full min-h-[48px] px-4 rounded-xl font-semibold text-base inline-flex items-center justify-center gap-2 transition-all"
          style={{
            background: "linear-gradient(135deg, #F2A93B, #E85D3F)",
            color: "#130E0B",
            fontFamily: "var(--font-inter), sans-serif",
            opacity: isProcessing ? 0.7 : 1,
            cursor: isProcessing ? "wait" : "pointer",
          }}
        >
          <Scissors className="w-4 h-4" aria-hidden="true" />
          <span>{isProcessing ? "Processing…" : "Use this crop"}</span>
        </button>
      </div>
    </div>
  );
}
