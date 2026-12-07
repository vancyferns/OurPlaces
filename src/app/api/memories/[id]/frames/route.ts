import { NextRequest, NextResponse } from "next/server";
import {
  getSessionUser,
  getStore,
  canCollaborateInMemory,
  getGalleryFramesForUser,
  makeId,
  verifyMutationOrigin,
} from "@/lib/server-store";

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
    return NextResponse.json({ error: "Gallery not found" }, { status: 404 });
  }

  if (!canCollaborateInMemory(user.id, memory)) {
    return NextResponse.json(
      { error: "Only the gallery owner and invited collaborators can upload photos." },
      { status: 403 }
    );
  }

  try {
    const body = (await request.json()) as {
      assetIds?: string[];
      caption?: string;
    };

    const assetIds = Array.isArray(body.assetIds)
      ? body.assetIds.filter((aid) => typeof aid === "string")
      : [];

    if (assetIds.length === 0) {
      return NextResponse.json({ error: "No media assets provided" }, { status: 400 });
    }

    const caption = typeof body.caption === "string" ? body.caption.trim() || null : null;
    const attachedIds: string[] = [];

    for (const assetId of assetIds) {
      const asset = store.mediaAssets.get(assetId);
      if (asset && asset.owner_id === user.id) {
        asset.memory_id = id;
        if (caption) asset.caption = caption;
        attachedIds.push(assetId);
      }
    }

    if (attachedIds.length === 0) {
      return NextResponse.json({ error: "No matching user-owned assets found" }, { status: 400 });
    }

    if (!memory.cover_image) {
      memory.cover_image = attachedIds[0];
    }

    // Also add a celebratory photo roll entry in the gallery thread
    const entryId = makeId("ent");
    store.threadEntries.set(entryId, {
      id: entryId,
      memory_id: id,
      asset_id: attachedIds[0],
      type: "photo",
      content:
        caption ||
        `Added ${attachedIds.length} ${attachedIds.length === 1 ? "frame" : "frames"} to the gallery`,
      photos: attachedIds,
      voice_note: null,
      sticky_color: "sand",
      created_by: user.id,
      allowed_user_ids: null,
      date_created: new Date().toISOString(),
    });

    memory.date_updated = new Date().toISOString();

    return NextResponse.json(
      { frames: getGalleryFramesForUser(memory, user.id) },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }
}
