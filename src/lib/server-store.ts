import crypto from "crypto";
import type { NextRequest } from "next/server";

// ─── Types ────────────────────────────────────────────────────────────────────

export type VisibilityMode = "private" | "selected_friends" | "all_friends";

export type UserRecord = {
  id: string;
  first_name: string;
  last_name: string | null;
  email: string;
  avatar: string | null;
  password_hash: string;
};

export type PublicUser = Omit<UserRecord, "password_hash">;

export type StorageConfig = {
  user_id: string;
  provider: "cloudinary";
  cloud_name: string;
  api_key: string;
  api_secret_encrypted: string;
  delivery_type: "authenticated" | "upload";
  updated_at: string;
};

export type MemoryRole = "owner" | "collaborator" | "viewer";

export type MediaAssetRecord = {
  id: string;
  owner_id: string;
  memory_id: string | null;
  provider: "cloudinary" | "local";
  cloud_name?: string;
  public_id?: string;
  resource_type?: "image" | "video" | "raw";
  delivery_type?: "authenticated" | "private" | "upload";
  format?: string;
  version?: string | number;
  filename_download: string;
  mime_type: string;
  filesize: number;
  caption?: string | null;
  likes: string[];
  /** Optional narrower ACL within a memory; if empty/null, inherits memory ACL */
  allowed_user_ids: string[] | null;
  /** Local fallback payload when user hasn't connected Cloudinary */
  local_base64?: string;
  /** Safe filename inside src/assets/images for seeded demo photography */
  local_file?: string;
  created_at: string;
};

export type MemoryRecord = {
  id: string;
  status: "published" | "draft" | "archived";
  title: string;
  description: string | null;
  date: string;
  location: { type: "Point"; coordinates: [number, number] } | null;
  location_name: string | null;
  cover_image: string | null;
  category: "school" | "travel" | "birthday" | "university" | "everyday";
  memory_color: string | null;
  created_by: string;
  visibility: VisibilityMode;
  collaborators: string[];
  viewers: string[];
  shared_with: string[];
  allow_downloads: boolean;
  allow_reshare: boolean;
  likes: string[];
  date_created: string;
  date_updated: string;
};

export type ThreadEntryRecord = {
  id: string;
  memory_id: string;
  asset_id?: string | null;
  type: "text" | "voice" | "photo" | "video" | "reaction";
  content: string | null;
  photos: string[];
  voice_note: string | null;
  sticky_color: string | null;
  created_by: string;
  /** Optional narrower ACL inside the memory thread */
  allowed_user_ids: string[] | null;
  date_created: string;
};

export type FriendshipRecord = {
  id: string;
  requester: string;
  recipient: string;
  status: "pending" | "accepted";
  date_created: string;
};

type StoreState = {
  users: Map<string, UserRecord>;
  friendships: Map<string, FriendshipRecord>;
  storageConfigs: Map<string, StorageConfig>;
  mediaAssets: Map<string, MediaAssetRecord>;
  memories: Map<string, MemoryRecord>;
  threadEntries: Map<string, ThreadEntryRecord>;
  sessionSecret: Buffer;
  encryptionKey: Buffer;
};

// ─── Crypto & Key Management ─────────────────────────────────────────────────

function deriveKeyFromEnv(envVar: string | undefined, fallbackKeyName: "__sessionKey" | "__encKey"): Buffer {
  if (envVar && envVar.trim().length > 0) {
    return crypto.createHash("sha256").update(envVar.trim()).digest();
  }
  const g = globalThis as unknown as Record<string, Buffer | undefined>;
  if (!g[fallbackKeyName]) {
    g[fallbackKeyName] = crypto.randomBytes(32);
  }
  return g[fallbackKeyName]!;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(hash, "hex");
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

export function encryptSecret(plaintext: string): string {
  const key = getStore().encryptionKey;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("base64url")}.${tag.toString("base64url")}.${encrypted.toString("base64url")}`;
}

export function decryptSecret(ciphertext: string): string {
  const [ivB64, tagB64, dataB64] = ciphertext.split(".");
  if (!ivB64 || !tagB64 || !dataB64) throw new Error("Invalid encrypted payload");
  const key = getStore().encryptionKey;
  const decipher = crypto.createDecipheriv(
    "aes-256-gcm",
    key,
    Buffer.from(ivB64, "base64url")
  );
  decipher.setAuthTag(Buffer.from(tagB64, "base64url"));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataB64, "base64url")),
    decipher.final(),
  ]);
  return decrypted.toString("utf8");
}

// ─── Session Tokens ──────────────────────────────────────────────────────────

export const SESSION_COOKIE_NAME = "ourplaces_session";

export function signSessionToken(userId: string): string {
  const payload = Buffer.from(
    JSON.stringify({ uid: userId, exp: Date.now() + 7 * 24 * 60 * 60 * 1000 })
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getStore().sessionSecret)
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string): string | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = crypto
    .createHmac("sha256", getStore().sessionSecret)
    .update(payload)
    .digest();
  const actual = Buffer.from(sig, "base64url");
  if (expected.length !== actual.length || !crypto.timingSafeEqual(expected, actual)) {
    return null;
  }
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      uid?: string;
      exp?: number;
    };
    if (!data.uid || !data.exp || data.exp < Date.now()) return null;
    return data.uid;
  } catch {
    return null;
  }
}

export function getSessionUser(request: NextRequest): UserRecord | null {
  const authHeader = request.headers.get("authorization");
  let token: string | undefined;
  if (authHeader?.startsWith("Bearer ")) {
    token = authHeader.slice(7).trim();
  }
  if (!token) {
    token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  }
  if (!token) return null;
  const userId = verifySessionToken(token);
  if (!userId) return null;
  return getStore().users.get(userId) ?? null;
}

export function verifyMutationOrigin(request: NextRequest): boolean {
  if (request.headers.get("x-requested-with") === "XMLHttpRequest") return true;
  if (request.headers.get("authorization")?.startsWith("Bearer ")) return true;
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  if (!origin) return true; // same-origin non-browser or curl
  try {
    const parsedOrigin = new URL(origin);
    return !host || parsedOrigin.host === host;
  } catch {
    return false;
  }
}

export function toPublicUser(u: UserRecord): PublicUser {
  return {
    id: u.id,
    first_name: u.first_name,
    last_name: u.last_name,
    email: u.email,
    avatar: u.avatar,
  };
}

// ─── Cloudinary Signatures ───────────────────────────────────────────────────

export function signCloudinaryUpload(
  params: Record<string, string | number>,
  apiSecret: string
): string {
  const sorted = Object.keys(params)
    .filter((k) => params[k] !== undefined && params[k] !== "")
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  return crypto
    .createHash("sha1")
    .update(`${sorted}${apiSecret}`)
    .digest("hex");
}

export function signCloudinaryDeliveryUrl(options: {
  cloudName: string;
  apiSecret: string;
  publicId: string;
  resourceType: "image" | "video" | "raw";
  deliveryType: "authenticated" | "private" | "upload";
  format?: string;
  version?: string | number;
  transformations?: string;
}): string {
  const {
    cloudName,
    apiSecret,
    publicId,
    resourceType,
    deliveryType,
    format,
    version,
    transformations,
  } = options;

  const cleanPublicId = publicId.replace(/^\/+/, "");
  const extSuffix =
    format && !cleanPublicId.endsWith(`.${format}`) && resourceType !== "raw"
      ? `.${format}`
      : "";
  const assetPath = `${cleanPublicId}${extSuffix}`;

  const segmentsToSign: string[] = [];
  if (transformations) segmentsToSign.push(transformations);
  segmentsToSign.push(assetPath);
  const toSign = segmentsToSign.join("/");

  if (deliveryType === "upload") {
    const parts = [
      `https://res.cloudinary.com/${encodeURIComponent(cloudName)}/${resourceType}/upload`,
    ];
    if (transformations) parts.push(transformations);
    if (version) parts.push(`v${version}`);
    parts.push(assetPath);
    return parts.join("/");
  }

  const rawHash = crypto
    .createHash("sha1")
    .update(`${toSign}${apiSecret}`)
    .digest("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .slice(0, 8);

  const urlParts = [
    `https://res.cloudinary.com/${encodeURIComponent(cloudName)}/${resourceType}/${deliveryType}`,
    `s--${rawHash}--`,
  ];
  if (transformations) urlParts.push(transformations);
  if (version) urlParts.push(`v${version}`);
  urlParts.push(assetPath);
  return urlParts.join("/");
}

// ─── Seed & Singleton Store ──────────────────────────────────────────────────

function createSeededStore(): StoreState {
  const sessionSecret = deriveKeyFromEnv(process.env.SESSION_SECRET, "__sessionKey");
  const encryptionKey = deriveKeyFromEnv(process.env.STORAGE_ENCRYPTION_KEY, "__encKey");

  // 5 friends so user can test "share with 3 of 5 friends, exclude 2"
  const demoHash = hashPassword("keepsly123");
  const seedUsers: UserRecord[] = [
    {
      id: "user-maya",
      first_name: "Maya",
      last_name: "Lin",
      email: "maya@keepsly.app",
      avatar: null,
      password_hash: demoHash,
    },
    {
      id: "user-arjun",
      first_name: "Arjun",
      last_name: "Rao",
      email: "arjun@keepsly.app",
      avatar: null,
      password_hash: demoHash,
    },
    {
      id: "user-zara",
      first_name: "Zara",
      last_name: "Khan",
      email: "zara@keepsly.app",
      avatar: null,
      password_hash: demoHash,
    },
    {
      id: "user-kabir",
      first_name: "Kabir",
      last_name: "Mehta",
      email: "kabir@keepsly.app",
      avatar: null,
      password_hash: demoHash,
    },
    {
      id: "user-elena",
      first_name: "Elena",
      last_name: "Diaz",
      email: "elena@keepsly.app",
      avatar: null,
      password_hash: demoHash,
    },
  ];

  const users = new Map<string, UserRecord>();
  seedUsers.forEach((u) => users.set(u.id, u));

  const nowIso = new Date().toISOString();
  const friendships = new Map<string, FriendshipRecord>();
  // Connect all 5 friends with each other for immediate testing
  for (let i = 0; i < seedUsers.length; i++) {
    for (let j = i + 1; j < seedUsers.length; j++) {
      const id = `fr-${seedUsers[i].id}-${seedUsers[j].id}`;
      friendships.set(id, {
        id,
        requester: seedUsers[i].id,
        recipient: seedUsers[j].id,
        status: "accepted",
        date_created: nowIso,
      });
    }
  }

  const mediaAssets = new Map<string, MediaAssetRecord>();
  mediaAssets.set("asset-seed-1", {
    id: "asset-seed-1",
    owner_id: "user-maya",
    memory_id: "mem-1",
    provider: "local",
    resource_type: "image",
    filename_download: "goa-coastal-sunset.jpg",
    mime_type: "image/jpeg",
    filesize: 245000,
    caption: "Golden hour scooter ride along the Anjuna coast — Maya's roll",
    likes: ["user-maya", "user-arjun", "user-zara"],
    allowed_user_ids: null,
    local_file: "goa_coastal_sunset_1796664549390.jpg",
    created_at: "2026-01-22T18:10:00.000Z",
  });
  mediaAssets.set("asset-seed-1b", {
    id: "asset-seed-1b",
    owner_id: "user-arjun",
    memory_id: "mem-1",
    provider: "local",
    resource_type: "image",
    filename_download: "goa-bonfire-twilight.jpg",
    mime_type: "image/jpeg",
    filesize: 238000,
    caption: "Beach bonfire right after sunset — uploaded from Arjun's roll",
    likes: ["user-maya", "user-zara"],
    allowed_user_ids: null,
    local_file: "bonfire_beach_friends_1796664550832.jpg",
    created_at: "2026-01-22T20:15:00.000Z",
  });
  mediaAssets.set("asset-seed-2", {
    id: "asset-seed-2",
    owner_id: "user-maya",
    memory_id: "mem-2",
    provider: "local",
    resource_type: "image",
    filename_download: "wayanad-dawn-chai.jpg",
    mime_type: "image/jpeg",
    filesize: 260000,
    caption: "First cup of steaming chai over the misty Wayanad ridges",
    likes: ["user-maya", "user-arjun", "user-kabir", "user-elena"],
    allowed_user_ids: null,
    local_file: "wayanad_mist_hike_1796664548335.jpg",
    created_at: "2025-11-14T07:35:00.000Z",
  });
  mediaAssets.set("asset-seed-3", {
    id: "asset-seed-3",
    owner_id: "user-maya",
    memory_id: "mem-3",
    provider: "local",
    resource_type: "image",
    filename_download: "rooftop-sketchbook.jpg",
    mime_type: "image/jpeg",
    filesize: 251000,
    caption: "Blue hour sketchbook notes and Polaroids on the terrace",
    likes: ["user-maya"],
    allowed_user_ids: null,
    local_file: "rooftop_sketch_night_1796664549193.jpg",
    created_at: "2026-03-08T23:05:00.000Z",
  });
  mediaAssets.set("asset-seed-4", {
    id: "asset-seed-4",
    owner_id: "user-arjun",
    memory_id: "mem-4",
    provider: "local",
    resource_type: "image",
    filename_download: "16mm-film-night.jpg",
    mime_type: "image/jpeg",
    filesize: 249000,
    caption: "Projector beam & popcorn before the first reel started",
    likes: ["user-arjun", "user-maya", "user-zara"],
    allowed_user_ids: null,
    local_file: "vintage_film_projector_1796664550461.jpg",
    created_at: "2026-02-18T21:15:00.000Z",
  });
  mediaAssets.set("asset-seed-4b", {
    id: "asset-seed-4b",
    owner_id: "user-maya",
    memory_id: "mem-4",
    provider: "local",
    resource_type: "image",
    filename_download: "after-movie-terrace.jpg",
    mime_type: "image/jpeg",
    filesize: 215000,
    caption: "Lanterns still glowing on the terrace after credits rolled",
    likes: ["user-arjun"],
    allowed_user_ids: null,
    local_file: "rooftop_sketch_night_1796664549193.jpg",
    created_at: "2026-02-18T23:40:00.000Z",
  });

  const memories = new Map<string, MemoryRecord>();
  memories.set("mem-1", {
    id: "mem-1",
    status: "published",
    title: "Goa Golden Hour Scooter Trip",
    description:
      "Only Maya, Arjun, and Zara went on this coastal detour. Arjun and Zara have collaborator upload access; downloads and resharing are locked by Maya.",
    date: "2026-01-22T22:15:00.000Z",
    location: { type: "Point", coordinates: [73.7684, 15.5439] },
    location_name: "Anjuna, Goa",
    cover_image: "asset-seed-1",
    category: "travel",
    memory_color: "#F2A93B",
    created_by: "user-maya",
    visibility: "selected_friends",
    collaborators: ["user-arjun", "user-zara"],
    viewers: [],
    shared_with: ["user-arjun", "user-zara"],
    allow_downloads: false,
    allow_reshare: false,
    likes: ["user-maya", "user-arjun", "user-zara"],
    date_created: "2026-01-23T08:00:00.000Z",
    date_updated: "2026-01-23T08:00:00.000Z",
  });
  memories.set("mem-2", {
    id: "mem-2",
    status: "published",
    title: "Wayanad Dawn & Thermos Chai",
    description:
      "All five of us hiked before sunrise with lukewarm thermos chai. Arjun can co-upload frames while Zara, Kabir, and Elena have trusted viewer access.",
    date: "2025-11-14T07:30:00.000Z",
    location: { type: "Point", coordinates: [76.0886, 11.5122] },
    location_name: "Wayanad, Kerala",
    cover_image: "asset-seed-2",
    category: "everyday",
    memory_color: "#6E9F66",
    created_by: "user-maya",
    visibility: "all_friends",
    collaborators: ["user-arjun"],
    viewers: ["user-zara", "user-kabir", "user-elena"],
    shared_with: ["user-arjun", "user-zara", "user-kabir", "user-elena"],
    allow_downloads: true,
    allow_reshare: true,
    likes: ["user-maya", "user-arjun", "user-zara", "user-kabir"],
    date_created: "2025-11-14T10:00:00.000Z",
    date_updated: "2025-11-14T10:00:00.000Z",
  });
  memories.set("mem-3", {
    id: "mem-3",
    status: "published",
    title: "Midnight Rooftop Sketchbook",
    description: "Personal watercolor studies and Polaroid drafts kept strictly private to Maya.",
    date: "2026-03-08T23:00:00.000Z",
    location: { type: "Point", coordinates: [77.5946, 12.9716] },
    location_name: "Indiranagar, Bengaluru",
    cover_image: "asset-seed-3",
    category: "everyday",
    memory_color: "#E85D3F",
    created_by: "user-maya",
    visibility: "private",
    collaborators: [],
    viewers: [],
    shared_with: [],
    allow_downloads: false,
    allow_reshare: false,
    likes: ["user-maya"],
    date_created: "2026-03-09T09:15:00.000Z",
    date_updated: "2026-03-09T09:15:00.000Z",
  });
  memories.set("mem-4", {
    id: "mem-4",
    status: "published",
    title: "16mm Living Room Film Night",
    description:
      "Arjun hosted an analog film marathon. Maya co-uploaded her roll, and Zara + Kabir were invited as viewers.",
    date: "2026-02-18T21:00:00.000Z",
    location: { type: "Point", coordinates: [72.8258, 19.0596] },
    location_name: "Bandra, Mumbai",
    cover_image: "asset-seed-4",
    category: "birthday",
    memory_color: "#2D9596",
    created_by: "user-arjun",
    visibility: "selected_friends",
    collaborators: ["user-maya"],
    viewers: ["user-zara", "user-kabir"],
    shared_with: ["user-maya", "user-zara", "user-kabir"],
    allow_downloads: false,
    allow_reshare: true,
    likes: ["user-arjun", "user-maya", "user-zara"],
    date_created: "2026-02-19T11:00:00.000Z",
    date_updated: "2026-02-19T11:00:00.000Z",
  });

  const threadEntries = new Map<string, ThreadEntryRecord>();
  threadEntries.set("ent-1", {
    id: "ent-1",
    memory_id: "mem-1",
    asset_id: "asset-seed-1",
    type: "text",
    content: "Best sunrise ride we've ever done! Glad we kept this just between the three of us.",
    photos: [],
    voice_note: null,
    sticky_color: "mint",
    created_by: "user-arjun",
    allowed_user_ids: null,
    date_created: "2026-01-23T09:00:00.000Z",
  });
  threadEntries.set("ent-1b", {
    id: "ent-1b",
    memory_id: "mem-1",
    asset_id: "asset-seed-1b",
    type: "photo",
    content: "Added my beach bonfire shots from my roll!",
    photos: ["asset-seed-1b"],
    voice_note: null,
    sticky_color: "sand",
    created_by: "user-arjun",
    allowed_user_ids: null,
    date_created: "2026-01-23T09:03:00.000Z",
  });
  threadEntries.set("ent-2", {
    id: "ent-2",
    memory_id: "mem-1",
    asset_id: "asset-seed-1b",
    type: "text",
    content: "The colors around the fire look straight out of Portra 400!",
    photos: [],
    voice_note: null,
    sticky_color: "rose",
    created_by: "user-zara",
    allowed_user_ids: null,
    date_created: "2026-01-23T09:05:00.000Z",
  });
  threadEntries.set("ent-5", {
    id: "ent-5",
    memory_id: "mem-4",
    asset_id: "asset-seed-4",
    type: "text",
    content: "That vintage projector hummed like magic all evening.",
    photos: [],
    voice_note: null,
    sticky_color: "sand",
    created_by: "user-zara",
    allowed_user_ids: null,
    date_created: "2026-02-19T12:15:00.000Z",
  });

  return {
    users,
    friendships,
    storageConfigs: new Map(),
    mediaAssets,
    memories,
    threadEntries,
    sessionSecret,
    encryptionKey,
  };
}

export function getStore(): StoreState {
  const g = globalThis as unknown as { __ourPlacesStore?: StoreState };
  if (!g.__ourPlacesStore) {
    g.__ourPlacesStore = createSeededStore();
  }
  return g.__ourPlacesStore;
}

// ─── Access Control & Privacy Helpers ────────────────────────────────────────

export function areFriends(userA: string, userB: string): boolean {
  if (userA === userB) return true;
  const store = getStore();
  for (const fr of store.friendships.values()) {
    if (
      fr.status === "accepted" &&
      ((fr.requester === userA && fr.recipient === userB) ||
        (fr.requester === userB && fr.recipient === userA))
    ) {
      return true;
    }
  }
  return false;
}

export function getFriendIds(userId: string): string[] {
  const store = getStore();
  const ids: string[] = [];
  for (const fr of store.friendships.values()) {
    if (fr.status === "accepted") {
      if (fr.requester === userId) ids.push(fr.recipient);
      else if (fr.recipient === userId) ids.push(fr.requester);
    }
  }
  return ids;
}

export function getMemoryRole(userId: string, memory: MemoryRecord): MemoryRole | null {
  if (memory.created_by === userId) return "owner";
  if (memory.visibility === "private") return null;
  if (memory.collaborators.includes(userId)) return "collaborator";
  if (memory.visibility === "selected_friends") {
    if (memory.viewers.includes(userId) || memory.shared_with.includes(userId)) {
      return "viewer";
    }
    return null;
  }
  if (memory.visibility === "all_friends" && areFriends(userId, memory.created_by)) {
    return "viewer";
  }
  return null;
}

export function canAccessMemory(userId: string, memory: MemoryRecord): boolean {
  return getMemoryRole(userId, memory) !== null;
}

export function canCollaborateInMemory(userId: string, memory: MemoryRecord): boolean {
  const role = getMemoryRole(userId, memory);
  return role === "owner" || role === "collaborator";
}

export function canDownloadAsset(
  userId: string,
  asset: MediaAssetRecord,
  memory?: MemoryRecord | null
): boolean {
  if (asset.owner_id === userId) return true;
  if (!canAccessAsset(userId, asset)) return false;
  if (memory) return memory.allow_downloads === true;
  if (asset.memory_id) {
    const parent = getStore().memories.get(asset.memory_id);
    return parent ? parent.allow_downloads === true : false;
  }
  return false;
}

export function canReshareMemory(userId: string, memory: MemoryRecord): boolean {
  if (memory.created_by === userId) return true;
  if (!canAccessMemory(userId, memory)) return false;
  return memory.allow_reshare === true;
}

export function canAccessThreadEntry(
  userId: string,
  entry: ThreadEntryRecord,
  memory: MemoryRecord
): boolean {
  if (!canAccessMemory(userId, memory)) return false;
  if (entry.created_by === userId || memory.created_by === userId) return true;
  if (entry.allowed_user_ids && entry.allowed_user_ids.length > 0) {
    return entry.allowed_user_ids.includes(userId);
  }
  return true;
}

export function canAccessAsset(userId: string, asset: MediaAssetRecord): boolean {
  if (asset.owner_id === userId) return true;
  const store = getStore();
  if (asset.memory_id) {
    const memory = store.memories.get(asset.memory_id);
    if (!memory || !canAccessMemory(userId, memory)) return false;
  } else {
    // Unattached asset is only visible to its owner
    return false;
  }
  if (asset.allowed_user_ids && asset.allowed_user_ids.length > 0) {
    return asset.allowed_user_ids.includes(userId);
  }
  return true;
}

export function getGalleryFramesForUser(memory: MemoryRecord, userId: string) {
  const store = getStore();
  const frames: Array<{
    id: string;
    owner_id: string;
    owner_user: PublicUser | null;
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
  }> = [];

  for (const asset of store.mediaAssets.values()) {
    if (asset.memory_id !== memory.id) continue;
    if (!canAccessAsset(userId, asset)) continue;
    const isVisual =
      asset.resource_type === "image" ||
      asset.resource_type === "video" ||
      asset.mime_type.startsWith("image/") ||
      asset.mime_type.startsWith("video/");
    if (!isVisual) continue;

    const owner = store.users.get(asset.owner_id);
    frames.push({
      id: asset.id,
      owner_id: asset.owner_id,
      owner_user: owner ? toPublicUser(owner) : null,
      provider: asset.provider,
      cloud_name: asset.cloud_name ?? null,
      mime_type: asset.mime_type,
      resource_type:
        asset.resource_type ?? (asset.mime_type.startsWith("video/") ? "video" : "image"),
      filename_download: asset.filename_download,
      caption: asset.caption ?? null,
      likes: asset.likes ?? [],
      like_count: (asset.likes ?? []).length,
      liked_by_me: (asset.likes ?? []).includes(userId),
      can_download: canDownloadAsset(userId, asset, memory),
      created_at: asset.created_at,
    });
  }

  // Ensure cover_image appears first if present, then chronological
  frames.sort((a, b) => {
    if (a.id === memory.cover_image) return -1;
    if (b.id === memory.cover_image) return 1;
    return a.created_at.localeCompare(b.created_at);
  });

  return frames;
}

export function hydrateMemoryForUser(m: MemoryRecord, userId: string) {
  const store = getStore();
  const creator = store.users.get(m.created_by);
  const collaboratorUsers = m.collaborators
    .map((uid) => store.users.get(uid))
    .filter((u): u is NonNullable<typeof u> => Boolean(u))
    .map(toPublicUser);
  const viewerUsers = m.viewers
    .map((uid) => store.users.get(uid))
    .filter((u): u is NonNullable<typeof u> => Boolean(u))
    .map(toPublicUser);
  const combinedUsers = Array.from(
    new Map([...collaboratorUsers, ...viewerUsers].map((u) => [u.id, u])).values()
  );

  const frames = getGalleryFramesForUser(m, userId);
  const commentCount = Array.from(store.threadEntries.values()).filter(
    (e) => e.memory_id === m.id && canAccessThreadEntry(userId, e, m) && e.type === "text"
  ).length;

  return {
    ...m,
    created_by: creator ? toPublicUser(creator) : m.created_by,
    collaborator_users: collaboratorUsers,
    viewer_users: viewerUsers,
    tagged_friends: combinedUsers,
    like_count: (m.likes ?? []).length,
    liked_by_me: (m.likes ?? []).includes(userId),
    my_role: getMemoryRole(userId, m),
    frame_count: frames.length,
    comment_count: commentCount,
    preview_assets: frames.slice(0, 4).map((f) => f.id),
  };
}

export function makeId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}
