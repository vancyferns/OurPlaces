"use client";

import { useState, useCallback, useRef, useEffect } from "react";

type PickedLocation = {
  lat: number;
  lng: number;
};

type MiniMapPickerProps = {
  value: PickedLocation | null;
  onChange: (location: PickedLocation) => void;
};

// ─── Nominatim result type ─────────────────────────────────────────────────────

type NominatimResult = {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
};

// ─── Lazy map loader ──────────────────────────────────────────────────────────

let MapImported = false;
let _MapComponent: React.ComponentType<{
  value: PickedLocation | null;
  onChange: (location: PickedLocation) => void;
}> | null = null;

async function loadMapModules() {
  if (MapImported) return;
  await Promise.all([
    import("react-map-gl/maplibre"),
    import("maplibre-gl/dist/maplibre-gl.css" as string),
  ]);
  MapImported = true;
}

// ─── Location search bar ──────────────────────────────────────────────────────

function LocationSearch({
  onSelect,
}: {
  onSelect: (lat: number, lng: number, name: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<NominatimResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [open, setOpen] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const search = useCallback(async (q: string) => {
    if (!q.trim() || q.trim().length < 2) {
      setResults([]);
      setOpen(false);
      return;
    }
    setIsSearching(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}&limit=5`,
        { headers: { "Accept-Language": "en" } }
      );
      const data: NominatimResult[] = await res.json();
      setResults(data);
      setOpen(data.length > 0);
    } catch {
      setResults([]);
    } finally {
      setIsSearching(false);
    }
  }, []);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const q = e.target.value;
    setQuery(q);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => search(q), 500);
  }

  function handleSelect(r: NominatimResult) {
    const lat = parseFloat(r.lat);
    const lng = parseFloat(r.lon);
    onSelect(lat, lng, r.display_name);
    setQuery(r.display_name.split(",").slice(0, 2).join(",").trim());
    setOpen(false);
    setResults([]);
  }

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <span
          className="absolute left-3 top-1/2 -translate-y-1/2 text-sm pointer-events-none"
          aria-hidden="true"
        >
          🔍
        </span>
        <input
          id="location-search"
          type="text"
          value={query}
          onChange={handleChange}
          placeholder="Search for a place… e.g. Wayanad, Kerala"
          autoComplete="off"
          className="w-full rounded-xl pl-9 pr-4 py-3 text-sm outline-none transition-all duration-200"
          style={{
            background: "rgba(26,20,16,0.6)",
            border: "1px solid rgba(200,169,110,0.2)",
            color: "#f0ebe6",
            fontFamily: "var(--font-inter), sans-serif",
          }}
          onFocus={(e) => {
            e.currentTarget.style.borderColor = "#c8a96e";
            e.currentTarget.style.boxShadow = "0 0 0 3px rgba(200,169,110,0.12)";
            if (results.length > 0) setOpen(true);
          }}
          onBlur={(e) => {
            e.currentTarget.style.borderColor = "rgba(200,169,110,0.2)";
            e.currentTarget.style.boxShadow = "none";
          }}
        />
        {isSearching && (
          <div
            className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full border-2 animate-spin"
            style={{ borderColor: "rgba(200,169,110,0.3)", borderTopColor: "#c8a96e" }}
          />
        )}
      </div>

      {open && results.length > 0 && (
        <ul
          className="absolute z-50 w-full mt-1 rounded-xl overflow-hidden shadow-2xl"
          style={{
            background: "rgba(30,24,16,0.98)",
            border: "1px solid rgba(200,169,110,0.2)",
            backdropFilter: "blur(12px)",
          }}
        >
          {results.map((r) => (
            <li key={r.place_id}>
              <button
                type="button"
                className="w-full text-left px-4 py-3 text-sm transition-colors duration-150 flex items-start gap-2"
                style={{ fontFamily: "var(--font-inter), sans-serif", color: "#c0b0a2" }}
                onMouseEnter={(e) =>
                  (e.currentTarget.style.background = "rgba(200,169,110,0.1)")
                }
                onMouseLeave={(e) =>
                  (e.currentTarget.style.background = "transparent")
                }
                onClick={() => handleSelect(r)}
              >
                <span className="mt-0.5 flex-shrink-0" aria-hidden="true">📍</span>
                <span className="line-clamp-2">{r.display_name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ─── Map component (dynamically loaded) ──────────────────────────────────────

function MaplibrePicker({
  value,
  flyTo,
  onChange,
}: {
  value: PickedLocation | null;
  flyTo: PickedLocation | null;
  onChange: (loc: PickedLocation) => void;
}) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [mods, setMods] = useState<{
    Map: any;
    Marker: any;
    NavigationControl: any;
  } | null>(null);

  const [viewState, setViewState] = useState({
    longitude: value?.lng ?? 77.5946,
    latitude: value?.lat ?? 12.9716,
    zoom: value ? 12 : 5,
  });

  // Fly to location when flyTo changes
  useEffect(() => {
    if (flyTo) {
      setViewState((prev) => ({
        ...prev,
        longitude: flyTo.lng,
        latitude: flyTo.lat,
        zoom: 13,
      }));
    }
  }, [flyTo]);

  // Load map modules
  useEffect(() => {
    if (typeof window === "undefined") return;
    Promise.all([
      import("react-map-gl/maplibre"),
      import("maplibre-gl/dist/maplibre-gl.css" as string),
    ]).then(([mod]) => {
      setMods({
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        Map: mod.Map as any,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        Marker: mod.Marker as any,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        NavigationControl: mod.NavigationControl as any,
      });
    });
  }, []);

  if (!mods) {
    return (
      <div
        className="w-full h-64 rounded-xl flex items-center justify-center"
        style={{ background: "rgba(45,36,25,0.5)", border: "1px solid rgba(200,169,110,0.1)" }}
      >
        <div
          className="w-6 h-6 rounded-full border-2 animate-spin"
          style={{ borderColor: "rgba(200,169,110,0.3)", borderTopColor: "#c8a96e" }}
          aria-label="Loading map"
        />
      </div>
    );
  }

  const { Map, Marker, NavigationControl } = mods;

  return (
    <div
      className="relative w-full h-64 rounded-xl overflow-hidden"
      style={{ border: "1px solid rgba(200,169,110,0.15)" }}
    >
      <Map
        {...viewState}
        onMove={(e: { viewState: typeof viewState }) => setViewState(e.viewState)}
        onClick={(e: { lngLat: { lat: number; lng: number } }) =>
          onChange({ lat: e.lngLat.lat, lng: e.lngLat.lng })
        }
        style={{ width: "100%", height: "100%" }}
        mapStyle="https://tiles.openfreemap.org/styles/liberty"
        cursor="crosshair"
      >
        {value && (
          <Marker longitude={value.lng} latitude={value.lat} anchor="bottom">
            <div
              style={{
                width: 20,
                height: 20,
                borderRadius: "50%",
                background: "#d96b52",
                border: "3px solid #fff",
                boxShadow: "0 2px 8px rgba(0,0,0,0.4)",
              }}
            />
          </Marker>
        )}
        <NavigationControl position="top-right" />
      </Map>

      {!value && (
        <div
          className="absolute bottom-2 left-2 right-2 text-center py-2 px-3 rounded-lg text-xs pointer-events-none"
          style={{
            background: "rgba(26,20,16,0.7)",
            backdropFilter: "blur(8px)",
            color: "#9c8878",
            fontFamily: "var(--font-inter), sans-serif",
          }}
        >
          Search above or click on the map to drop a pin 📍
        </div>
      )}

      {value && (
        <div
          className="absolute bottom-2 left-2 py-1 px-3 rounded-lg text-xs"
          style={{
            background: "rgba(26,20,16,0.75)",
            backdropFilter: "blur(8px)",
            color: "#c8a96e",
            fontFamily: "var(--font-inter, monospace)",
          }}
        >
          {value.lat.toFixed(5)}, {value.lng.toFixed(5)}
        </div>
      )}
    </div>
  );
}

// ─── Public component ──────────────────────────────────────────────────────────

export function MiniMapPicker({ value, onChange }: MiniMapPickerProps) {
  const [flyTo, setFlyTo] = useState<PickedLocation | null>(null);

  function handleSearchSelect(lat: number, lng: number) {
    const loc = { lat, lng };
    onChange(loc);
    setFlyTo(loc);
  }

  return (
    <div className="space-y-3">
      <LocationSearch onSelect={handleSearchSelect} />
      <MaplibrePicker value={value} flyTo={flyTo} onChange={onChange} />
    </div>
  );
}
