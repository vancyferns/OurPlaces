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
  /** Optional narrower ACL within a memory; if empty/null, inherits memory ACL */
  allowed_user_ids: string[] | null;
  /** Local fallback payload when user hasn't connected Cloudinary */
  local_base64?: string;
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
  shared_with: string[];
  date_created: string;
  date_updated: string;
};

export type ThreadEntryRecord = {
  id: string;
  memory_id: string;
  type: "text" | "voice" | "photo" | "video" | "reaction";
  content: string | null;
  photos: string[];
  voice_note: string | null;
  sticky_color: string | null;
  created_by: string;
  is_future_message: boolean;
  unlock_date: string | null;
  /** Optional narrower ACL inside the memory thread */
  allowed_user_ids: string[] | null;
  date_created: string;
};

export type CapsuleRecord = {
  id: string;
  title: string;
  unlock_date: string;
  is_unlocked: boolean;
  created_by: string;
  contributors: string[];
  memories: string[];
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
  capsules: Map<string, CapsuleRecord>;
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

function makeSeedSvgBuffer(bg1: string, bg2: string, emoji: string, caption: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${bg1}"/>
        <stop offset="100%" stop-color="${bg2}"/>
      </linearGradient>
    </defs>
    <rect width="800" height="600" fill="url(#g)"/>
    <circle cx="620" cy="140" r="90" fill="rgba(255,248,240,0.08)"/>
    <circle cx="180" cy="460" r="140" fill="rgba(255,248,240,0.05)"/>
    <text x="400" y="290" font-size="110" text-anchor="middle" dominant-baseline="middle">${emoji}</text>
    <text x="400" y="420" font-family="Georgia, serif" font-size="28" fill="rgba(253,248,240,0.75)" text-anchor="middle">${caption}</text>
  </svg>`;
  return Buffer.from(svg, "utf8").toString("base64");
}

function createSeededStore(): StoreState {
  const sessionSecret = deriveKeyFromEnv(process.env.SESSION_SECRET, "__sessionKey");
  const encryptionKey = deriveKeyFromEnv(process.env.STORAGE_ENCRYPTION_KEY, "__encKey");

  // 5 friends so user can test "share with 3 of 5 friends, exclude 2"
  const demoHash = hashPassword("ourplaces123");
  const seedUsers: UserRecord[] = [
    {
      id: "user-maya",
      first_name: "Maya",
      last_name: "Lin",
      email: "maya@ourplaces.app",
      avatar: null,
      password_hash: demoHash,
    },
    {
      id: "user-arjun",
      first_name: "Arjun",
      last_name: "Rao",
      email: "arjun@ourplaces.app",
      avatar: null,
      password_hash: demoHash,
    },
    {
      id: "user-zara",
      first_name: "Zara",
      last_name: "Khan",
      email: "zara@ourplaces.app",
      avatar: null,
      password_hash: demoHash,
    },
    {
      id: "user-kabir",
      first_name: "Kabir",
      last_name: "Mehta",
      email: "kabir@ourplaces.app",
      avatar: null,
      password_hash: demoHash,
    },
    {
      id: "user-elena",
      first_name: "Elena",
      last_name: "Diaz",
      email: "elena@ourplaces.app",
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
    filename_download: "goa-trip.svg",
    mime_type: "image/svg+xml",
    filesize: 1024,
    allowed_user_ids: null,
    local_base64: makeSeedSvgBuffer("#1f2e2b", "#557a4d", "🌊", "Goa Trip (Maya, Arjun, Zara)"),
    created_at: nowIso,
  });
  mediaAssets.set("asset-seed-2", {
    id: "asset-seed-2",
    owner_id: "user-maya",
    memory_id: "mem-2",
    provider: "local",
    filename_download: "wayanad.svg",
    mime_type: "image/svg+xml",
    filesize: 1024,
    allowed_user_ids: null,
    local_base64: makeSeedSvgBuffer("#2d2419", "#5c4d37", "⛰️", "Wayanad Mist (All 5 Friends)"),
    created_at: nowIso,
  });
  mediaAssets.set("asset-seed-3", {
    id: "asset-seed-3",
    owner_id: "user-maya",
    memory_id: "mem-3",
    provider: "local",
    filename_download: "solo-journal.svg",
    mime_type: "image/svg+xml",
    filesize: 1024,
    allowed_user_ids: null,
    local_base64: makeSeedSvgBuffer("#3d221c", "#8b3a2f", "📓", "Private Note (Only Maya)"),
    created_at: nowIso,
  });

  const memories = new Map<string, MemoryRecord>();
  memories.set("mem-1", {
    id: "mem-1",
    status: "published",
    title: "Goa Scooter Trip (3 of 5 Friends)",
    description:
      "Only Maya, Arjun, and Zara went on this coastal detour. Kabir and Elena cannot see this post or open its photos.",
    date: "2026-01-22T22:15:00.000Z",
    location: { type: "Point", coordinates: [73.7684, 15.5439] },
    location_name: "Anjuna, Goa",
    cover_image: "asset-seed-1",
    category: "travel",
    memory_color: "mint",
    created_by: "user-maya",
    visibility: "selected_friends",
    shared_with: ["user-arjun", "user-zara"],
    date_created: "2026-01-23T08:00:00.000Z",
    date_updated: "2026-01-23T08:00:00.000Z",
  });
  memories.set("mem-2", {
    id: "mem-2",
    status: "published",
    title: "Misty Morning at Chembra",
    description:
      "All five of us hiked before sunrise with lukewarm thermos chai. The clouds parted at the heart-shaped lake for five minutes.",
    date: "2025-11-14T07:30:00.000Z",
    location: { type: "Point", coordinates: [76.0886, 11.5122] },
    location_name: "Wayanad, Kerala",
    cover_image: "asset-seed-2",
    category: "everyday",
    memory_color: "sand",
    created_by: "user-maya",
    visibility: "all_friends",
    shared_with: [],
    date_created: "2025-11-14T10:00:00.000Z",
    date_updated: "2025-11-14T10:00:00.000Z",
  });
  memories.set("mem-3", {
    id: "mem-3",
    status: "published",
    title: "Midnight Rooftop Sketchbook",
    description: "Personal reflections kept strictly private to Maya.",
    date: "2026-03-08T23:00:00.000Z",
    location: { type: "Point", coordinates: [77.5946, 12.9716] },
    location_name: "Indiranagar, Bengaluru",
    cover_image: "asset-seed-3",
    category: "everyday",
    memory_color: "rose",
    created_by: "user-maya",
    visibility: "private",
    shared_with: [],
    date_created: "2026-03-09T09:15:00.000Z",
    date_updated: "2026-03-09T09:15:00.000Z",
  });

  const now = Date.now();
  const pastUnlock = new Date(now - 7 * 24 * 60 * 60 * 1000).toISOString();
  const futureUnlock = new Date(now + 180 * 24 * 60 * 60 * 1000).toISOString();
  const readyCapsuleDate = new Date(now - 2 * 24 * 60 * 60 * 1000).toISOString();

  const threadEntries = new Map<string, ThreadEntryRecord>();
  threadEntries.set("ent-1", {
    id: "ent-1",
    memory_id: "mem-1",
    type: "text",
    content: "Best sunrise ride we've ever done! Glad we kept this just between the three of us.",
    photos: [],
    voice_note: null,
    sticky_color: "mint",
    created_by: "user-arjun",
    is_future_message: false,
    unlock_date: null,
    allowed_user_ids: null,
    date_created: "2026-01-23T09:00:00.000Z",
  });
  threadEntries.set("ent-2", {
    id: "ent-2",
    memory_id: "mem-1",
    type: "reaction",
    content: "🔥",
    photos: [],
    voice_note: null,
    sticky_color: null,
    created_by: "user-zara",
    is_future_message: false,
    unlock_date: null,
    allowed_user_ids: null,
    date_created: "2026-01-23T09:05:00.000Z",
  });
  threadEntries.set("ent-3", {
    id: "ent-3",
    memory_id: "mem-2",
    type: "text",
    content: "Future message unlocked: let's plan the next mountain trip soon!",
    photos: [],
    voice_note: null,
    sticky_color: "sand",
    created_by: "user-maya",
    is_future_message: true,
    unlock_date: pastUnlock,
    allowed_user_ids: null,
    date_created: "2025-11-14T12:00:00.000Z",
  });
  threadEntries.set("ent-4", {
    id: "ent-4",
    memory_id: "mem-1",
    type: "text",
    content: "Sealed note for our 1-year Goa anniversary!",
    photos: [],
    voice_note: null,
    sticky_color: "rose",
    created_by: "user-zara",
    is_future_message: true,
    unlock_date: futureUnlock,
    allowed_user_ids: null,
    date_created: "2026-01-24T10:00:00.000Z",
  });

  const capsules = new Map<string, CapsuleRecord>();
  capsules.set("cap-1", {
    id: "cap-1",
    title: "Goa Trio Vault",
    unlock_date: readyCapsuleDate,
    is_unlocked: false,
    created_by: "user-maya",
    contributors: ["user-maya", "user-arjun", "user-zara"],
    memories: ["mem-1"],
    date_created: "2026-01-25T10:00:00.000Z",
  });
  capsules.set("cap-2", {
    id: "cap-2",
    title: "All Five of Us 2026",
    unlock_date: futureUnlock,
    is_unlocked: false,
    created_by: "user-maya",
    contributors: ["user-maya", "user-arjun", "user-zara", "user-kabir", "user-elena"],
    memories: ["mem-2"],
    date_created: "2026-02-01T10:00:00.000Z",
  });

  return {
    users,
    friendships,
    storageConfigs: new Map(),
    mediaAssets,
    memories,
    threadEntries,
    capsules,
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

// ─── Access Control Helpers ──────────────────────────────────────────────────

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

export function canAccessMemory(userId: string, memory: MemoryRecord): boolean {
  if (memory.created_by === userId) return true;
  if (memory.visibility === "private") return false;
  if (memory.visibility === "selected_friends") {
    return memory.shared_with.includes(userId);
  }
  if (memory.visibility === "all_friends") {
    return areFriends(userId, memory.created_by);
  }
  return false;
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

export function makeId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}
