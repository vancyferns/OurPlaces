import { NextRequest, NextResponse } from "next/server";
import {
  getSessionUser,
  getStore,
  canAccessMemory,
  canAccessAsset,
  canReshareMemory,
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

  if (!canAccessMemory(user.id, memory)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = (await request.json()) as {
      action?: "toggle_gallery_like" | "toggle_asset_like" | "reshare";
      assetId?: string;
    };

    if (body.action === "toggle_gallery_like") {
      if (!Array.isArray(memory.likes)) memory.likes = [];
      const exists = memory.likes.includes(user.id);
      memory.likes = exists
        ? memory.likes.filter((uid) => uid !== user.id)
        : [...memory.likes, user.id];

      return NextResponse.json(
        { liked: !exists, like_count: memory.likes.length },
        { status: 200 }
      );
    }

    if (body.action === "toggle_asset_like") {
      const asset = body.assetId ? store.mediaAssets.get(body.assetId) : null;
      if (!asset || asset.memory_id !== id || !canAccessAsset(user.id, asset)) {
        return NextResponse.json({ error: "Frame not found or inaccessible" }, { status: 404 });
      }
      if (!Array.isArray(asset.likes)) asset.likes = [];
      const exists = asset.likes.includes(user.id);
      asset.likes = exists
        ? asset.likes.filter((uid) => uid !== user.id)
        : [...asset.likes, user.id];

      return NextResponse.json(
        { liked: !exists, like_count: asset.likes.length },
        { status: 200 }
      );
    }

    if (body.action === "reshare") {
      if (!canReshareMemory(user.id, memory)) {
        return NextResponse.json(
          { error: "Resharing is disabled by the gallery owner." },
          { status: 403 }
        );
      }
      return NextResponse.json(
        { ok: true, sharePath: `/memory/${id}` },
        { status: 200 }
      );
    }

    return NextResponse.json({ error: "Unsupported interaction action" }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }
}
