import { NextRequest, NextResponse } from "next/server";
import {
  getSessionUser,
  getStore,
  canAccessMemory,
  toPublicUser,
  makeId,
  verifyMutationOrigin,
  type MemoryRecord,
  type VisibilityMode,
} from "@/lib/server-store";

function hydrateMemory(m: MemoryRecord) {
  const store = getStore();
  const creator = store.users.get(m.created_by);
  const sharedUsers = m.shared_with
    .map((uid) => store.users.get(uid))
    .filter((u): u is NonNullable<typeof u> => Boolean(u))
    .map(toPublicUser);

  return {
    ...m,
    created_by: creator ? toPublicUser(creator) : m.created_by,
    tagged_friends: sharedUsers,
  };
}

export async function GET(request: NextRequest) {
  const user = getSessionUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const store = getStore();
  const visible = Array.from(store.memories.values())
    .filter((m) => m.status === "published" && canAccessMemory(user.id, m))
    .sort((a, b) => b.date.localeCompare(a.date))
    .map(hydrateMemory);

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
      visibility?: VisibilityMode;
      shared_with?: string[];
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
    const sharedWith = Array.isArray(body.shared_with)
      ? body.shared_with.filter((id) => typeof id === "string" && store.users.has(id) && id !== user.id)
      : [];

    const id = makeId("mem");
    const nowIso = new Date().toISOString();

    const memory: MemoryRecord = {
      id,
      status: "published",
      title,
      description: typeof body.description === "string" ? body.description.trim() || null : null,
      date: body.date || nowIso,
      location: body.location ?? null,
      location_name: typeof body.location_name === "string" ? body.location_name.trim() || null : null,
      cover_image: typeof body.cover_image === "string" ? body.cover_image : null,
      category: body.category ?? "everyday",
      memory_color: body.memory_color ?? null,
      created_by: user.id,
      visibility,
      shared_with: visibility === "selected_friends" ? sharedWith : [],
      date_created: nowIso,
      date_updated: nowIso,
    };

    store.memories.set(id, memory);

    // Attach cover image asset to this memory so asset ACL matches memory ACL
    if (memory.cover_image) {
      const asset = store.mediaAssets.get(memory.cover_image);
      if (asset && asset.owner_id === user.id) {
        asset.memory_id = id;
      }
    }

    return NextResponse.json({ data: hydrateMemory(memory) }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }
}
