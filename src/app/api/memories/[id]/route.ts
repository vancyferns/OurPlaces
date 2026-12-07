import { NextRequest, NextResponse } from "next/server";
import {
  getSessionUser,
  getStore,
  canAccessMemory,
  getGalleryFramesForUser,
  hydrateMemoryForUser,
  verifyMutationOrigin,
  type VisibilityMode,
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
    return NextResponse.json(
      { error: "You don't have permission to view this memory." },
      { status: 403 }
    );
  }

  return NextResponse.json(
    {
      data: {
        ...hydrateMemoryForUser(memory, user.id),
        frames: getGalleryFramesForUser(memory, user.id),
      },
    },
    { status: 200 }
  );
}

export async function PATCH(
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

  if (memory.created_by !== user.id) {
    return NextResponse.json(
      { error: "Only the gallery owner can change sharing and privacy rules." },
      { status: 403 }
    );
  }

  try {
    const body = (await request.json()) as {
      visibility?: VisibilityMode;
      collaborators?: string[];
      viewers?: string[];
      shared_with?: string[];
      allow_downloads?: boolean;
      allow_reshare?: boolean;
    };

    if (
      body.visibility === "private" ||
      body.visibility === "selected_friends" ||
      body.visibility === "all_friends"
    ) {
      memory.visibility = body.visibility;
    }

    const filterValid = (arr: unknown) =>
      Array.isArray(arr)
        ? Array.from(
            new Set(
              arr.filter(
                (uid): uid is string =>
                  typeof uid === "string" && store.users.has(uid) && uid !== user.id
              )
            )
          )
        : null;

    const nextCollaborators = filterValid(body.collaborators);
    if (nextCollaborators !== null) {
      memory.collaborators = memory.visibility === "private" ? [] : nextCollaborators;
    }

    const nextViewers = filterValid(body.viewers);
    if (nextViewers !== null) {
      const collabSet = new Set(memory.collaborators);
      memory.viewers =
        memory.visibility === "selected_friends"
          ? nextViewers.filter((uid) => !collabSet.has(uid))
          : [];
    } else if (Array.isArray(body.shared_with)) {
      const collabSet = new Set(memory.collaborators);
      memory.viewers =
        memory.visibility === "selected_friends"
          ? (filterValid(body.shared_with) ?? []).filter((uid) => !collabSet.has(uid))
          : [];
    }

    if (memory.visibility === "private") {
      memory.collaborators = [];
      memory.viewers = [];
    } else if (memory.visibility === "all_friends") {
      memory.viewers = [];
    }

    memory.shared_with = Array.from(new Set([...memory.collaborators, ...memory.viewers]));

    if (typeof body.allow_downloads === "boolean") {
      memory.allow_downloads = body.allow_downloads;
    }
    if (typeof body.allow_reshare === "boolean") {
      memory.allow_reshare = body.allow_reshare;
    }

    memory.date_updated = new Date().toISOString();

    return NextResponse.json(
      {
        data: {
          ...hydrateMemoryForUser(memory, user.id),
          frames: getGalleryFramesForUser(memory, user.id),
        },
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }
}
