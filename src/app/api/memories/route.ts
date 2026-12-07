import { NextRequest, NextResponse } from "next/server";
import {
  getSessionUser,
  getStore,
  canAccessMemory,
  hydrateMemoryForUser,
  makeId,
  verifyMutationOrigin,
  type MemoryRecord,
  type VisibilityMode,
} from "@/lib/server-store";

export async function GET(request: NextRequest) {
  const user = getSessionUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const store = getStore();
  const visible = Array.from(store.memories.values())
    .filter((m) => m.status === "published" && canAccessMemory(user.id, m))
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((m) => hydrateMemoryForUser(m, user.id));

  return NextResponse.json({ data: visible }, { status: 200 });
}

export async function POST(request: NextRequest) {
  if (!verifyMutationOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const user = getSessionUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      title?: string;
      description?: string | null;
      date?: string;
      category?: MemoryRecord["category"];
      memory_color?: string | null;
      location?: MemoryRecord["location"];
      location_name?: string | null;
      cover_image?: string | null;
      initial_photos?: string[];
      visibility?: VisibilityMode;
      collaborators?: string[];
      viewers?: string[];
      shared_with?: string[];
      allow_downloads?: boolean;
      allow_reshare?: boolean;
    };

    const title = typeof body.title === "string" ? body.title.trim() : "";
    if (!title) {
      return NextResponse.json({ error: "Title is required" }, { status: 400 });
    }

    const visibility: VisibilityMode =
      body.visibility === "private" ||
      body.visibility === "selected_friends" ||
      body.visibility === "all_friends"
        ? body.visibility
        : "selected_friends";

    const store = getStore();
    const filterValidUsers = (arr?: string[]) =>
      Array.isArray(arr)
        ? Array.from(
            new Set(arr.filter((id) => typeof id === "string" && store.users.has(id) && id !== user.id))
          )
        : [];

    const collaborators = visibility === "private" ? [] : filterValidUsers(body.collaborators);
    const collabSet = new Set(collaborators);
    const rawViewers =
      Array.isArray(body.viewers) && body.viewers.length > 0
        ? filterValidUsers(body.viewers)
        : filterValidUsers(body.shared_with);
    const viewers =
      visibility === "selected_friends" ? rawViewers.filter((id) => !collabSet.has(id)) : [];

    const sharedWith =
      visibility === "private"
        ? []
        : Array.from(new Set([...collaborators, ...viewers]));

    const id = makeId("mem");
    const nowIso = new Date().toISOString();

    const coverId = typeof body.cover_image === "string" ? body.cover_image : null;
    const extraPhotoIds = Array.isArray(body.initial_photos)
      ? body.initial_photos.filter((pid) => typeof pid === "string")
      : [];

    const firstValidCover = coverId || extraPhotoIds[0] || null;

    const memory: MemoryRecord = {
      id,
      status: "published",
      title,
      description: typeof body.description === "string" ? body.description.trim() || null : null,
      date: body.date || nowIso,
      location: body.location ?? null,
      location_name: typeof body.location_name === "string" ? body.location_name.trim() || null : null,
      cover_image: firstValidCover,
      category: body.category ?? "everyday",
      memory_color: body.memory_color ?? null,
      created_by: user.id,
      visibility,
      collaborators,
      viewers,
      shared_with: sharedWith,
      allow_downloads: Boolean(body.allow_downloads),
      allow_reshare: Boolean(body.allow_reshare),
      likes: [],
      date_created: nowIso,
      date_updated: nowIso,
    };

    store.memories.set(id, memory);

    // Attach cover image + initial gallery roll photos owned by creator
    const allAssetIds = Array.from(
      new Set([...(firstValidCover ? [firstValidCover] : []), ...extraPhotoIds])
    );
    for (const assetId of allAssetIds) {
      const asset = store.mediaAssets.get(assetId);
      if (asset && asset.owner_id === user.id) {
        asset.memory_id = id;
      }
    }

    return NextResponse.json({ data: hydrateMemoryForUser(memory, user.id) }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }
}
