"use client";

/**
 * MapCanvas — the actual Mapbox GL JS map.
 * This file is ALWAYS imported dynamically with ssr:false from memory-map.tsx.
 * It can freely use window/document and mapbox-gl.
 */

import { useState, useCallback, useRef } from "react";
import Map, { Marker, NavigationControl, type MapRef } from "react-map-gl/maplibre";
import "maplibre-gl/dist/maplibre-gl.css";
import { Camera } from "lucide-react";
import type { Memory } from "@/lib/directus";
import { getThumbnailUrl } from "@/lib/directus";

// ─── Deterministic tilt (same fn as memory-card) ─────────────────────────────
function getRotation(id: string): number {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash << 5) - hash + id.charCodeAt(i);
    hash |= 0;
  }
  return (Math.abs(hash) % 7) - 3; // -3 to 3 deg
}

// ─── Polaroid pin marker ──────────────────────────────────────────────────────
function PolaroidPin({
  memory,
  onClick,
  isSelected,
}: {
  memory: Memory;
  onClick: () => void;
  isSelected: boolean;
}) {
  const coverFileId =
    typeof memory.cover_image === "string"
      ? memory.cover_image
      : memory.cover_image?.id ?? null;

  const thumbUrl = coverFileId
    ? getThumbnailUrl(coverFileId, { width: 120, height: 120, fit: "cover", format: "webp", quality: 70 })
    : null;

  const tilt = getRotation(memory.id);

  return (
    <div
      role="button"
      aria-label={`Memory pin: ${memory.title}`}
      onClick={(e) => { e.stopPropagation(); onClick(); }}
      style={{
        width: 48,
        height: 58,
        background: "#fdf8f0",
        padding: "3px 3px 12px",
        borderRadius: "1px",
        boxShadow: isSelected
          ? "0 0 0 3px #c8a96e, 0 6px 24px rgba(200,169,110,0.5)"
          : "2px 4px 14px rgba(0,0,0,0.5)",
        transform: `rotate(${tilt}deg) scale(${isSelected ? 1.2 : 1})`,
        cursor: "pointer",
        transition: "transform 0.2s, box-shadow 0.2s",
        position: "relative",
        userSelect: "none",
      }}
    >
      {thumbUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={thumbUrl}
          alt=""
          style={{ width: "100%", height: 38, objectFit: "cover", display: "block" }}
        />
      ) : (
        <div
          style={{
            width: "100%",
            height: 38,
            background: "linear-gradient(135deg, #2A1F18, #3A2C22)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#F2A93B",
          }}
          aria-hidden="true"
        >
          <Camera className="w-4 h-4" />
        </div>
      )}
      {/* Pin stem */}
      <div
        style={{
          position: "absolute",
          bottom: -8,
          left: "50%",
          transform: "translateX(-50%)",
          width: 0,
          height: 0,
          borderLeft: "5px solid transparent",
          borderRight: "5px solid transparent",
          borderTop: "8px solid #c8a96e",
        }}
        aria-hidden="true"
      />
    </div>
  );
}

// ─── MapCanvas ────────────────────────────────────────────────────────────────
type Props = {
  memories: Memory[];
  onSelectMemory: (memory: Memory) => void;
  selectedId: string | null;
};

export function MapCanvas({ memories, onSelectMemory, selectedId }: Props) {
  const mapRef = useRef<MapRef>(null);
  const [viewState, setViewState] = useState({
    longitude: 77.5946,
    latitude: 15.0,
    zoom: 5,
  });

  const handleMarkerClick = useCallback(
    (memory: Memory) => {
      onSelectMemory(memory);
      // Fly to memory location
      if (memory.location) {
        mapRef.current?.flyTo({
          center: [
            memory.location.coordinates[0],
            memory.location.coordinates[1],
          ],
          zoom: 12,
          duration: 1200,
          essential: true,
        });
      }
    },
    [onSelectMemory]
  );

  const validMemories = memories.filter((m) => m.location != null);

  return (
    <Map
      ref={mapRef}
      {...viewState}
      onMove={(e) => setViewState(e.viewState)}
      style={{
        width: "100%",
        height: "100%",
        filter: "sepia(0.4) saturate(1.2) hue-rotate(-10deg) contrast(1.1)",
      }}
      mapStyle="https://tiles.openfreemap.org/styles/liberty"
      onClick={() => {/* deselect on map click could go here */}}
      reuseMaps
    >
      {/* Navigation control */}
      <NavigationControl
        position="top-right"
        style={{ marginTop: 8, marginRight: 8 }}
      />

      {/* Memory markers */}
      {validMemories.map((memory) => (
        <Marker
          key={memory.id}
          longitude={memory.location!.coordinates[0]}
          latitude={memory.location!.coordinates[1]}
          anchor="bottom"
          offset={[0, 8] as [number, number]}
        >
          <PolaroidPin
            memory={memory}
            onClick={() => handleMarkerClick(memory)}
            isSelected={memory.id === selectedId}
          />
        </Marker>
      ))}
    </Map>
  );
}
