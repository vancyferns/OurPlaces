import { NextRequest, NextResponse } from "next/server";
import {
  getSessionUser,
  getStore,
  canAccessMemory,
  toPublicUser,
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

  const creator = store.users.get(memory.created_by);
  const sharedUsers = memory.shared_with
    .map((uid) => store.users.get(uid))
    .filter((u): u is NonNullable<typeof u> => Boolean(u))
    .map(toPublicUser);

  return NextResponse.json(
    {
      data: {
        ...memory,
        created_by: creator ? toPublicUser(creator) : memory.created_by,
        tagged_friends: sharedUsers,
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
      { error: "Only the memory creator can change sharing permissions." },
      { status: 403 }
    );
  }

  try {
    const body = (await request.json()) as {
      visibility?: VisibilityMode;
      shared_with?: string[];
    };

    if (
      body.visibility === "private" ||
      body.visibility === "selected_friends" ||
      body.visibility === "all_friends"
    ) {
      memory.visibility = body.visibility;
    }

    if (Array.isArray(body.shared_with)) {
      memory.shared_with = body.shared_with.filter(
        (uid) => typeof uid === "string" && store.users.has(uid) && uid !== user.id
      );
    }

    if (memory.visibility !== "selected_friends") {
      memory.shared_with = [];
    }

    memory.date_updated = new Date().toISOString();

    const creator = store.users.get(memory.created_by);
    const sharedUsers = memory.shared_with
      .map((uid) => store.users.get(uid))
      .filter((u): u is NonNullable<typeof u> => Boolean(u))
      .map(toPublicUser);

    return NextResponse.json(
      {
        data: {
          ...memory,
          created_by: creator ? toPublicUser(creator) : memory.created_by,
          tagged_friends: sharedUsers,
        },
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }
}
