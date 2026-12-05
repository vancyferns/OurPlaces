import { NextRequest, NextResponse } from "next/server";
import { getSessionUser, getStore, verifyMutationOrigin } from "@/lib/server-store";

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
  const capsule = getStore().capsules.get(id);
  if (!capsule) {
    return NextResponse.json({ error: "Capsule not found" }, { status: 404 });
  }

  if (capsule.created_by !== user.id && !capsule.contributors.includes(user.id)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (new Date(capsule.unlock_date) > new Date()) {
    return NextResponse.json({ error: "Capsule cannot be unlocked before its unlock date" }, { status: 400 });
  }

  capsule.is_unlocked = true;
  return NextResponse.json({ data: capsule }, { status: 200 });
}
