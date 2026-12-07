import { NextRequest, NextResponse } from "next/server";
import {
  getSessionUser,
  getStore,
  canAccessMemory,
  canCollaborateInMemory,
  canAccessThreadEntry,
  toPublicUser,
  makeId,
  verifyMutationOrigin,
  type ThreadEntryRecord,
} from "@/lib/server-store";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = getSessionUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const store = getStore();
  const memory = store.memories.get(id);

  if (!memory) {
    return NextResponse.json({ error: "Memory not found" }, { status: 404 });
  }
  if (!canAccessMemory(user.id, memory)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const assetIdFilter = request.nextUrl.searchParams.get("assetId");

  const entries = Array.from(store.threadEntries.values())
    .filter((e) => {
      if (e.memory_id !== id || !canAccessThreadEntry(user.id, e, memory)) return false;
      if (assetIdFilter && e.asset_id !== assetIdFilter) return false;
      return true;
    })
    .sort((a, b) => a.date_created.localeCompare(b.date_created))
    .map((e) => {
      const author = store.users.get(e.created_by);
      return {
        ...e,
        created_by: author ? toPublicUser(author) : e.created_by,
      };
    });

  return NextResponse.json({ data: entries }, { status: 200 });
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifyMutationOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const user = getSessionUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const store = getStore();
  const memory = store.memories.get(id);

  if (!memory) {
    return NextResponse.json({ error: "Memory not found" }, { status: 404 });
  }
  if (!canAccessMemory(user.id, memory)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = (await request.json()) as {
      type?: ThreadEntryRecord["type"];
      content?: string | null;
      asset_id?: string | null;
      photos?: string[];
      voice_note?: string | null;
      sticky_color?: string | null;
      allowed_user_ids?: string[] | null;
    };

    const entryType: ThreadEntryRecord["type"] = body.type ?? "text";
    const photoIds = Array.isArray(body.photos) ? body.photos.filter((p) => typeof p === "string") : [];
    const voiceId = typeof body.voice_note === "string" ? body.voice_note : null;

    // Viewers can comment & react, while only Owner + Collaborators can upload photos, videos, or voice notes
    const isMediaContribution =
      entryType === "photo" ||
      entryType === "video" ||
      entryType === "voice" ||
      photoIds.length > 0 ||
      Boolean(voiceId);

    if (isMediaContribution && !canCollaborateInMemory(user.id, memory)) {
      return NextResponse.json(
        { error: "Only the gallery owner and invited collaborators can upload media." },
        { status: 403 }
      );
    }

    const allowedIds = Array.isArray(body.allowed_user_ids) && body.allowed_user_ids.length > 0
      ? Array.from(new Set([...body.allowed_user_ids.filter((u) => store.users.has(u)), user.id]))
      : null;

    // Bind uploaded media assets to this memory & optional narrower friend subset
    for (const assetId of [...photoIds, ...(voiceId ? [voiceId] : [])]) {
      const asset = store.mediaAssets.get(assetId);
      if (asset && asset.owner_id === user.id) {
        asset.memory_id = id;
        asset.allowed_user_ids = allowedIds;
      }
    }

    const linkedAssetId =
      typeof body.asset_id === "string" && store.mediaAssets.get(body.asset_id)?.memory_id === id
        ? body.asset_id
        : photoIds[0] ?? null;

    const entryId = makeId("ent");
    const entry: ThreadEntryRecord = {
      id: entryId,
      memory_id: id,
      asset_id: linkedAssetId,
      type: entryType,
      content: typeof body.content === "string" ? body.content.trim() || null : null,
      photos: photoIds,
      voice_note: voiceId,
      sticky_color: body.sticky_color ?? null,
      created_by: user.id,
      allowed_user_ids: allowedIds,
      date_created: new Date().toISOString(),
    };

    store.threadEntries.set(entryId, entry);

    return NextResponse.json(
      {
        data: {
          ...entry,
          created_by: toPublicUser(user),
        },
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }
}
