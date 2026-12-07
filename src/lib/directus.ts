/**
 * Client data layer and TypeScript schema for Our Places.
 *
 * When NEXT_PUBLIC_DIRECTUS_URL is configured, requests use Directus directly.
 * Otherwise, requests route through the built-in Next.js API backend featuring:
 *   - Per-user Cloudinary signed direct uploads & authenticated delivery URLs
 *   - Fine-grained per-post and per-asset friend access control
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

const ENV_DIRECTUS_URL = process.env.NEXT_PUBLIC_DIRECTUS_URL?.trim() ?? "";
const IS_STANDALONE_MODE = ENV_DIRECTUS_URL.length === 0;
const DIRECTUS_URL = ENV_DIRECTUS_URL || "http://localhost:8055";

// ─── TypeScript Schema ────────────────────────────────────────────────────────

export type VisibilityMode = "private" | "selected_friends" | "all_friends";

export type DirectusUser = {
  id: string;
  first_name: string | null;
  last_name: string | null;
  email: string;
  avatar: string | null;
};

export type GeoPoint = {
  type: "Point";
  coordinates: [longitude: number, latitude: number];
};

export type DirectusFile = {
  id: string;
  filename_download: string;
  title: string | null;
  type: string;
  filesize: number;
};

export type MemoryRole = "owner" | "collaborator" | "viewer";

export type GalleryFrame = {
  id: string;
  owner_id: string;
  owner_user: DirectusUser | null;
  provider: "cloudinary" | "local";
  cloud_name: string | null;
  mime_type: string;
  resource_type: "image" | "video" | "raw";
  filename_download: string;
  caption: string | null;
  likes: string[];
  like_count: number;
  liked_by_me: boolean;
  can_download: boolean;
  created_at: string;
};

export type Memory = {
  id: string;
  status: "published" | "draft" | "archived";
  title: string;
  description: string | null;
  date: string;
  location: GeoPoint | null;
  location_name: string | null;
  cover_image: string | DirectusFile | null;
  category: "school" | "travel" | "birthday" | "university" | "everyday";
  memory_color: string | null;
  created_by: string | DirectusUser | null;
  tagged_friends: string[] | DirectusUser[];
  visibility?: VisibilityMode;
  collaborators?: string[];
  viewers?: string[];
  collaborator_users?: DirectusUser[];
  viewer_users?: DirectusUser[];
  shared_with?: string[];
  allow_downloads?: boolean;
  allow_reshare?: boolean;
  likes?: string[];
  like_count?: number;
  liked_by_me?: boolean;
  my_role?: MemoryRole | null;
  frame_count?: number;
  comment_count?: number;
  preview_assets?: string[];
  frames?: GalleryFrame[];
  date_created: string;
  date_updated: string;
};

export type ThreadEntry = {
  id: string;
  memory_id: string | Memory;
  asset_id?: string | null;
  type: "text" | "voice" | "photo" | "video" | "reaction";
  content: string | null;
  photos: string[] | DirectusFile[];
  voice_note: string | DirectusFile | null;
  sticky_color: string | null;
  created_by: string | DirectusUser | null;
  allowed_user_ids?: string[] | null;
  date_created: string;
};

export type Friendship = {
  id: string;
  requester: string | DirectusUser;
  recipient: string | DirectusUser;
  status: "pending" | "accepted";
  date_created: string;
};

export type Schema = {
  memories: Memory[];
  thread_entries: ThreadEntry[];
  friendships: Friendship[];
};

export type CloudinaryStatus = {
  configured: boolean;
  provider?: "cloudinary";
  cloudName?: string;
  apiKeyMasked?: string;
  deliveryType?: "authenticated" | "upload";
  updatedAt?: string;
};

// ─── Client Types ────────────────────────────────────────────────────────────

type OurPlacesClient = DirectusClient<Schema> &
  RestClient<Schema> &
  AuthenticationClient<Schema>;

type OurPlacesRealtimeClient = DirectusClient<Schema> &
  WebSocketClient<Schema> &
  AuthenticationClient<Schema>;

// ─── Standalone API Client Helpers ───────────────────────────────────────────

let memorySessionToken: string | null = null;

export function setClientSessionToken(token: string | null) {
  memorySessionToken = token;
}

async function apiFetch<T = unknown>(url: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("X-Requested-With", "XMLHttpRequest");
  if (memorySessionToken && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${memorySessionToken}`);
  }

  const res = await fetch(url, {
    ...init,
    headers,
    credentials: "include",
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(
      (data as { error?: string })?.error || `Request failed (${res.status})`
    ) as Error & {
      response?: { status: number };
      errors?: { message: string }[];
    };
    err.response = { status: res.status };
    err.errors = [{ message: err.message }];
    throw err;
  }
  return data as T;
}

type SdkCommandSpec = {
  path?: string;
  method?: string;
  params?: Record<string, unknown>;
  body?: unknown;
};

const localRealtimeListeners = new Set<(collection: string, item: unknown) => void>();

async function uploadToUserCloudOrFallback(formData: FormData): Promise<unknown> {
  const files = formData.getAll("file").filter((f): f is File => typeof f !== "string");
  if (files.length === 0) {
    throw new Error("No files selected for upload");
  }

  // Check if the signed-in user has their own Cloudinary cloud configured
  let signData: {
    configured: boolean;
    cloudName: string;
    apiKey: string;
    timestamp: number;
    folder: string;
    type: "authenticated" | "upload";
    signature: string;
  } | null = null;

  try {
    signData = await apiFetch("/api/cloudinary/sign-upload", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
  } catch {
    signData = null;
  }

  if (signData && signData.configured) {
    const uploadedMeta: DirectusFile[] = [];

    for (const file of files) {
      const cldFd = new FormData();
      cldFd.append("file", file);
      cldFd.append("api_key", signData.apiKey);
      cldFd.append("timestamp", String(signData.timestamp));
      cldFd.append("folder", signData.folder);
      cldFd.append("type", signData.type);
      cldFd.append("signature", signData.signature);

      const cldRes = await fetch(
        `https://api.cloudinary.com/v1_1/${encodeURIComponent(signData.cloudName)}/auto/upload`,
        { method: "POST", body: cldFd }
      );
      const cldJson = (await cldRes.json()) as {
        public_id?: string;
        resource_type?: "image" | "video" | "raw";
        type?: "authenticated" | "private" | "upload";
        format?: string;
        version?: number;
        bytes?: number;
        error?: { message?: string };
      };

      if (!cldRes.ok || !cldJson.public_id) {
        throw new Error(cldJson.error?.message || "Cloudinary upload failed");
      }

      const filename = file instanceof File && file.name ? file.name : `upload.${cldJson.format || "bin"}`;
      const registered = await apiFetch<DirectusFile>("/api/media", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider: "cloudinary",
          cloudName: signData.cloudName,
          publicId: cldJson.public_id,
          resourceType: cldJson.resource_type ?? "image",
          deliveryType: cldJson.type ?? signData.type,
          format: cldJson.format,
          version: cldJson.version,
          filename,
          mimeType: file.type || "application/octet-stream",
          filesize: cldJson.bytes ?? file.size,
        }),
      });
      uploadedMeta.push(registered);
    }

    return uploadedMeta.length === 1 ? uploadedMeta[0] : uploadedMeta;
  }

  // Fallback to server-side ephemeral storage if user hasn't linked Cloudinary yet
  const headers: Record<string, string> = { "X-Requested-With": "XMLHttpRequest" };
  if (memorySessionToken) headers.Authorization = `Bearer ${memorySessionToken}`;

  const res = await fetch("/api/media", {
    method: "POST",
    headers,
    body: formData,
    credentials: "include",
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error((data as { error?: string })?.error || "Upload failed");
  }
  return data;
}

async function executeStandaloneRequest(command: unknown): Promise<unknown> {
  const spec: SdkCommandSpec =
    typeof command === "function" ? (command as () => SdkCommandSpec)() : (command as SdkCommandSpec);

  const path = spec?.path ?? "";
  const method = (spec?.method ?? "GET").toUpperCase();
  const params = spec?.params ?? {};

  if (path === "/users/me" && method === "GET") {
    const res = await apiFetch<{ user: DirectusUser }>("/api/auth/me");
    return res.user;
  }

  if (path === "/files" && method === "POST") {
    return uploadToUserCloudOrFallback(spec.body as FormData);
  }

  // Memories
  if (path === "/items/memories" && method === "GET") {
    const res = await apiFetch<{ data: Memory[] }>("/api/memories");
    return res.data;
  }
  if (path === "/items/memories" && method === "POST") {
    const res = await apiFetch<{ data: Memory }>("/api/memories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: typeof spec.body === "string" ? spec.body : JSON.stringify(spec.body),
    });
    return res.data;
  }
  const memMatch = path.match(/^\/items\/memories\/([^/]+)$/);
  if (memMatch && method === "GET") {
    const res = await apiFetch<{ data: Memory }>(`/api/memories/${encodeURIComponent(memMatch[1])}`);
    return res.data;
  }
  if (memMatch && method === "PATCH") {
    const res = await apiFetch<{ data: Memory }>(`/api/memories/${encodeURIComponent(memMatch[1])}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: typeof spec.body === "string" ? spec.body : JSON.stringify(spec.body),
    });
    return res.data;
  }

  // Thread entries
  if (path === "/items/thread_entries" && method === "GET") {
    const filter = params.filter as Record<string, Record<string, unknown>> | undefined;
    const memoryId = filter?.memory_id?._eq;
    if (typeof memoryId === "string") {
      const res = await apiFetch<{ data: ThreadEntry[] }>(
        `/api/memories/${encodeURIComponent(memoryId)}/thread`
      );
      return res.data;
    }
    return [];
  }
  if (path === "/items/thread_entries" && method === "POST") {
    const payload =
      typeof spec.body === "string"
        ? (JSON.parse(spec.body) as Record<string, unknown>)
        : (spec.body as Record<string, unknown>);
    const memoryId = String(payload.memory_id ?? "");
    const res = await apiFetch<{ data: ThreadEntry }>(
      `/api/memories/${encodeURIComponent(memoryId)}/thread`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }
    );
    localRealtimeListeners.forEach((fn) => fn("thread_entries", res.data));
    return res.data;
  }

  return null;
}

function createStandaloneClient(): OurPlacesClient {
  const client = {
    request: executeStandaloneRequest,
    login: async ({ email, password }: { email: string; password: string }) => {
      const res = await apiFetch<{ user: DirectusUser; token: string }>("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      setClientSessionToken(res.token);
      return { access_token: res.token, expires: 7 * 24 * 60 * 60 * 1000 };
    },
    logout: async () => {
      setClientSessionToken(null);
      await apiFetch("/api/auth/logout", { method: "POST" });
    },
  };
  return client as unknown as OurPlacesClient;
}

function createStandaloneRealtimeClient(): OurPlacesRealtimeClient {
  const rt = {
    connect: async () => {},
    subscribe: async (collection: string) => {
      let active = true;
      const queue: unknown[] = [];
      let notify: (() => void) | null = null;

      const listener = (col: string, item: unknown) => {
        if (!active || col !== collection) return;
        queue.push({ data: [item] });
        notify?.();
        notify = null;
      };
      localRealtimeListeners.add(listener);

      const subscription = {
        async *[Symbol.asyncIterator]() {
          while (active) {
            if (queue.length > 0) {
              yield queue.shift();
            } else {
              await new Promise<void>((resolve) => {
                notify = resolve;
              });
            }
          }
        },
      };

      const unsubscribe = () => {
        active = false;
        localRealtimeListeners.delete(listener);
        notify?.();
        notify = null;
      };

      return { subscription, unsubscribe };
    },
  };
  return rt as unknown as OurPlacesRealtimeClient;
}

// ─── Client Factory ──────────────────────────────────────────────────────────

export const directus: OurPlacesClient = IS_STANDALONE_MODE
  ? createStandaloneClient()
  : createDirectus<Schema>(DIRECTUS_URL)
      .with(authentication("cookie", { credentials: "include" }))
      .with(rest({ credentials: "include" }));

export function createRealtimeClient(): OurPlacesRealtimeClient {
  if (IS_STANDALONE_MODE) {
    return createStandaloneRealtimeClient();
  }
  return createDirectus<Schema>(DIRECTUS_URL)
    .with(authentication("cookie", { credentials: "include" }))
    .with(realtime());
}

// ─── Domain Helpers (Friends, Access Control, Per-User Cloudinary) ───────────

export async function getCloudinaryStatus(): Promise<CloudinaryStatus> {
  return apiFetch<CloudinaryStatus>("/api/storage/cloudinary");
}

export async function saveCloudinaryConfig(payload: {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
  deliveryType: "authenticated" | "upload";
}): Promise<CloudinaryStatus> {
  return apiFetch<CloudinaryStatus>("/api/storage/cloudinary", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export async function disconnectCloudinary(): Promise<CloudinaryStatus> {
  return apiFetch<CloudinaryStatus>("/api/storage/cloudinary", {
    method: "DELETE",
  });
}

export async function fetchFriendsData(): Promise<{
  friends: DirectusUser[];
  incomingRequests: Array<{ friendshipId: string; user: DirectusUser }>;
  outgoingRequests: Array<{ friendshipId: string; user: DirectusUser }>;
  suggestions: DirectusUser[];
}> {
  return apiFetch("/api/friends");
}

export async function addFriend(payload: { email?: string; userId?: string }) {
  return apiFetch("/api/friends", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "add", ...payload }),
  });
}

export async function removeFriend(userId: string) {
  return apiFetch("/api/friends", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "remove", userId }),
  });
}

export async function updateMemoryAccess(
  memoryId: string,
  payload: {
    visibility: VisibilityMode;
    collaborators: string[];
    viewers: string[];
    allow_downloads: boolean;
    allow_reshare: boolean;
  }
): Promise<Memory> {
  const res = await apiFetch<{ data: Memory }>(
    `/api/memories/${encodeURIComponent(memoryId)}`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }
  );
  return res.data;
}

export async function addGalleryFrames(
  memoryId: string,
  payload: { assetIds: string[]; caption?: string }
): Promise<{ frames: GalleryFrame[] }> {
  return apiFetch<{ frames: GalleryFrame[] }>(
    `/api/memories/${encodeURIComponent(memoryId)}/frames`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }
  );
}

export async function toggleGalleryLike(
  memoryId: string
): Promise<{ liked: boolean; like_count: number }> {
  return apiFetch<{ liked: boolean; like_count: number }>(
    `/api/memories/${encodeURIComponent(memoryId)}/interact`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "toggle_gallery_like" }),
    }
  );
}

export async function toggleFrameLike(
  memoryId: string,
  assetId: string
): Promise<{ liked: boolean; like_count: number }> {
  return apiFetch<{ liked: boolean; like_count: number }>(
    `/api/memories/${encodeURIComponent(memoryId)}/interact`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "toggle_asset_like", assetId }),
    }
  );
}

export async function reshareGallery(
  memoryId: string
): Promise<{ ok: boolean; sharePath: string }> {
  return apiFetch<{ ok: boolean; sharePath: string }>(
    `/api/memories/${encodeURIComponent(memoryId)}/interact`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "reshare" }),
    }
  );
}

// ─── Asset URL Helpers ────────────────────────────────────────────────────────

export function getAssetUrl(fileId: string, accessToken?: string): string {
  if (IS_STANDALONE_MODE) {
    return `/api/media/${encodeURIComponent(fileId)}`;
  }
  const url = `${DIRECTUS_URL}/assets/${fileId}`;
  return accessToken ? `${url}?access_token=${accessToken}` : url;
}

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
  if (IS_STANDALONE_MODE) {
    const qs = params.toString();
    return `/api/media/${encodeURIComponent(fileId)}${qs ? `?${qs}` : ""}`;
  }
  if (accessToken) params.set("access_token", accessToken);
  const qs = params.toString();
  return `${DIRECTUS_URL}/assets/${fileId}${qs ? `?${qs}` : ""}`;
}

export function geoPointToLatLng(point: GeoPoint): [lat: number, lng: number] {
  return [point.coordinates[1], point.coordinates[0]];
}

export function latLngToGeoPoint(lat: number, lng: number): GeoPoint {
  return { type: "Point", coordinates: [lng, lat] };
}

export {
  readItems,
  readItem,
  createItem,
  updateItem,
  deleteItem,
  uploadFiles,
  withToken,
};
