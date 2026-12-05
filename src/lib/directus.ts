/**
 * Directus SDK client configuration and TypeScript type definitions
 * for the Our Places app collections.
 *
 * Usage:
 *   import { directus, getDirectusClient } from '@/lib/directus'
 */

import {
  createDirectus,
  rest,
  realtime,
  authentication,
  readItems,
  readItem,
  createItem,
  updateItem,
  deleteItem,
  uploadFiles,
  withToken,
  type DirectusClient,
  type RestClient,
  type WebSocketClient,
  type AuthenticationClient,
} from "@directus/sdk";

// ─── Environment ──────────────────────────────────────────────────────────────

const DIRECTUS_URL =
  process.env.NEXT_PUBLIC_DIRECTUS_URL ?? "http://localhost:8055";

// ─── TypeScript Schema ────────────────────────────────────────────────────────

/**
 * Directus built-in user type (subset of fields we use).
 */
export type DirectusUser = {
  id: string;
  first_name: string | null;
  last_name: string | null;
  email: string;
  avatar: string | null;
};

/**
 * GeoJSON Point geometry as stored in Directus Geometry fields.
 * Directus returns PostGIS geometry as GeoJSON.
 */
export type GeoPoint = {
  type: "Point";
  coordinates: [longitude: number, latitude: number];
};

/**
 * A file relation returned by Directus (when ?fields includes the relation).
 */
export type DirectusFile = {
  id: string;
  filename_download: string;
  title: string | null;
  type: string;
  filesize: number;
};

/**
 * memories — core memory records.
 */
export type Memory = {
  id: string;
  status: "published" | "draft" | "archived";
  title: string;
  description: string | null;
  date: string; // ISO datetime string
  location: GeoPoint | null;
  location_name: string | null;
  cover_image: string | DirectusFile | null;
  category: "school" | "travel" | "birthday" | "university" | "everyday";
  /** Optional user-selected color for the memory card/cover theme */
  memory_color: string | null;
  created_by: string | DirectusUser | null;
  tagged_friends: string[] | DirectusUser[];
  date_created: string;
  date_updated: string;
};

/**
 * thread_entries — individual entries inside a memory thread.
 */
export type ThreadEntry = {
  id: string;
  memory_id: string | Memory;
  type: "text" | "voice" | "photo" | "video" | "reaction";
  content: string | null;
  photos: string[] | DirectusFile[];
  voice_note: string | DirectusFile | null;
  /** Sticky note / entry theme color (e.g. "sand", "mint", or "#RRGGBB") */
  sticky_color: string | null;
  created_by: string | DirectusUser | null;
  is_future_message: boolean;
  unlock_date: string | null; // ISO datetime string
  date_created: string;
};

/**
 * memory_capsules — time-locked collections of memories.
 */
export type MemoryCapsule = {
  id: string;
  title: string;
  unlock_date: string; // ISO datetime string
  is_unlocked: boolean;
  contributors: string[] | DirectusUser[];
  memories: string[] | Memory[];
  songs: SongEntry[] | null;
  date_created: string;
};

export type SongEntry = {
  title: string;
  artist: string;
  spotify_url?: string;
  note?: string;
};

/**
 * friendships — social graph between users.
 */
export type Friendship = {
  id: string;
  requester: string | DirectusUser;
  recipient: string | DirectusUser;
  status: "pending" | "accepted";
  date_created: string;
};

/**
 * Full schema map for Directus SDK type inference.
 */
export type Schema = {
  memories: Memory[];
  thread_entries: ThreadEntry[];
  memory_capsules: MemoryCapsule[];
  friendships: Friendship[];
};

// ─── Client Factory ──────────────────────────────────────────────────────────

type OurPlacesClient = DirectusClient<Schema> &
  RestClient<Schema> &
  AuthenticationClient<Schema>;

type OurPlacesRealtimeClient = DirectusClient<Schema> &
  WebSocketClient<Schema> &
  AuthenticationClient<Schema>;

/**
 * REST client — for server-side and non-realtime usage.
 * Safe to import in Server Components.
 */
export const directus: OurPlacesClient = createDirectus<Schema>(DIRECTUS_URL)
  .with(authentication("cookie", { credentials: "include" }))
  .with(rest({ credentials: "include" }));

/**
 * Realtime (WebSocket) client — for client components only.
 * Import lazily from a "use client" component.
 */
export function createRealtimeClient(): OurPlacesRealtimeClient {
  return createDirectus<Schema>(DIRECTUS_URL)
    .with(authentication("cookie", { credentials: "include" }))
    .with(realtime());
}

// ─── Utility Helpers ─────────────────────────────────────────────────────────

/**
 * Build a full URL for a Directus-managed asset.
 * Pass an access token to serve private/protected files.
 */
export function getAssetUrl(fileId: string, accessToken?: string): string {
  const url = `${DIRECTUS_URL}/assets/${fileId}`;
  return accessToken ? `${url}?access_token=${accessToken}` : url;
}

/**
 * Build a thumbnail URL using Directus built-in image transforms.
 */
export function getThumbnailUrl(
  fileId: string,
  options: {
    width?: number;
    height?: number;
    quality?: number;
    fit?: "cover" | "contain" | "inside" | "outside";
    format?: "webp" | "jpg" | "png" | "avif";
  } = {},
  accessToken?: string
): string {
  const params = new URLSearchParams();
  if (options.width) params.set("width", String(options.width));
  if (options.height) params.set("height", String(options.height));
  if (options.quality) params.set("quality", String(options.quality));
  if (options.fit) params.set("fit", options.fit);
  if (options.format) params.set("format", options.format);
  if (accessToken) params.set("access_token", accessToken);
  const qs = params.toString();
  return `${DIRECTUS_URL}/assets/${fileId}${qs ? `?${qs}` : ""}`;
}

/**
 * Convert a GeoPoint to a [lat, lng] tuple (Mapbox uses [lng, lat]).
 */
export function geoPointToLatLng(point: GeoPoint): [lat: number, lng: number] {
  return [point.coordinates[1], point.coordinates[0]];
}

/**
 * Convert [lat, lng] pair to a Directus/PostGIS GeoJSON Point.
 */
export function latLngToGeoPoint(lat: number, lng: number): GeoPoint {
  return { type: "Point", coordinates: [lng, lat] };
}

// ─── Re-export SDK primitives for convenience ─────────────────────────────────
export {
  readItems,
  readItem,
  createItem,
  updateItem,
  deleteItem,
  uploadFiles,
  withToken,
};
