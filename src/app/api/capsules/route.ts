import { NextRequest, NextResponse } from "next/server";
import {
  getSessionUser,
  getStore,
  makeId,
  verifyMutationOrigin,
  type CapsuleRecord,
} from "@/lib/server-store";

export async function GET(request: NextRequest) {
  const user = getSessionUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const store = getStore();
  const visible = Array.from(store.capsules.values())
    .filter((c) => c.created_by === user.id || c.contributors.includes(user.id))
    .sort((a, b) => a.unlock_date.localeCompare(b.unlock_date));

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
      unlock_date?: string;
      contributors?: string[];
    };
    const title = typeof body.title === "string" ? body.title.trim() : "";
    if (!title || !body.unlock_date) {
      return NextResponse.json({ error: "Title and unlock date are required" }, { status: 400 });
    }

    const store = getStore();
    const contributors = Array.isArray(body.contributors)
      ? Array.from(new Set([user.id, ...body.contributors.filter((id) => store.users.has(id))]))
      : [user.id];

    const id = makeId("cap");
    const capsule: CapsuleRecord = {
      id,
      title,
      unlock_date: body.unlock_date,
      is_unlocked: false,
      created_by: user.id,
      contributors,
      memories: [],
      date_created: new Date().toISOString(),
    };
    store.capsules.set(id, capsule);

    return NextResponse.json({ data: capsule }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }
}
