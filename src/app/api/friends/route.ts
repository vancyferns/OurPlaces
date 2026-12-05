import { NextRequest, NextResponse } from "next/server";
import {
  getSessionUser,
  getStore,
  toPublicUser,
  makeId,
  verifyMutationOrigin,
} from "@/lib/server-store";

export async function GET(request: NextRequest) {
  const user = getSessionUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const store = getStore();
  const friends: ReturnType<typeof toPublicUser>[] = [];
  const incomingRequests: Array<{ friendshipId: string; user: ReturnType<typeof toPublicUser> }> = [];
  const outgoingRequests: Array<{ friendshipId: string; user: ReturnType<typeof toPublicUser> }> = [];
  const connectedIds = new Set<string>([user.id]);

  for (const fr of store.friendships.values()) {
    if (fr.requester === user.id || fr.recipient === user.id) {
      const otherId = fr.requester === user.id ? fr.recipient : fr.requester;
      const other = store.users.get(otherId);
      if (!other) continue;
      connectedIds.add(otherId);
      if (fr.status === "accepted") {
        friends.push(toPublicUser(other));
      } else if (fr.recipient === user.id) {
        incomingRequests.push({ friendshipId: fr.id, user: toPublicUser(other) });
      } else {
        outgoingRequests.push({ friendshipId: fr.id, user: toPublicUser(other) });
      }
    }
  }

  const suggestions = Array.from(store.users.values())
    .filter((u) => !connectedIds.has(u.id))
    .map(toPublicUser);

  return NextResponse.json(
    { friends, incomingRequests, outgoingRequests, suggestions },
    { status: 200 }
  );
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
      action?: "add" | "accept" | "remove";
      email?: string;
      userId?: string;
      friendshipId?: string;
    };

    const store = getStore();

    if (body.action === "accept" && body.friendshipId) {
      const fr = store.friendships.get(body.friendshipId);
      if (!fr || fr.recipient !== user.id) {
        return NextResponse.json({ error: "Friend request not found" }, { status: 404 });
      }
      fr.status = "accepted";
      return NextResponse.json({ success: true }, { status: 200 });
    }

    if (body.action === "remove" && body.userId) {
      for (const [id, fr] of store.friendships.entries()) {
        if (
          (fr.requester === user.id && fr.recipient === body.userId) ||
          (fr.recipient === user.id && fr.requester === body.userId)
        ) {
          store.friendships.delete(id);
        }
      }
      return NextResponse.json({ success: true }, { status: 200 });
    }

    // Add friend by email or userId
    const targetEmail = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const targetUser = body.userId
      ? store.users.get(body.userId)
      : Array.from(store.users.values()).find((u) => u.email.toLowerCase() === targetEmail);

    if (!targetUser) {
      return NextResponse.json({ error: "No user found with that email" }, { status: 404 });
    }
    if (targetUser.id === user.id) {
      return NextResponse.json({ error: "You cannot add yourself" }, { status: 400 });
    }

    const existing = Array.from(store.friendships.values()).find(
      (fr) =>
        (fr.requester === user.id && fr.recipient === targetUser.id) ||
        (fr.recipient === user.id && fr.requester === targetUser.id)
    );
    if (existing) {
      existing.status = "accepted";
      return NextResponse.json({ success: true, friend: toPublicUser(targetUser) }, { status: 200 });
    }

    const id = makeId("fr");
    store.friendships.set(id, {
      id,
      requester: user.id,
      recipient: targetUser.id,
      status: "accepted",
      date_created: new Date().toISOString(),
    });

    return NextResponse.json(
      { success: true, friend: toPublicUser(targetUser) },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
