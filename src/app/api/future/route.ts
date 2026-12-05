import { NextRequest, NextResponse } from "next/server";
import {
  getSessionUser,
  getStore,
  canAccessThreadEntry,
  toPublicUser,
} from "@/lib/server-store";

export async function GET(request: NextRequest) {
  const user = getSessionUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const store = getStore();
  const entries = Array.from(store.threadEntries.values())
    .filter((entry) => {
      if (!entry.is_future_message) return false;
      const memory = store.memories.get(entry.memory_id);
      if (!memory) return false;
      return canAccessThreadEntry(user.id, entry, memory);
    })
    .sort((a, b) => (a.unlock_date ?? "").localeCompare(b.unlock_date ?? ""))
    .map((entry) => {
      const author = store.users.get(entry.created_by);
      return {
        ...entry,
        created_by: author ? toPublicUser(author) : entry.created_by,
      };
    });

  return NextResponse.json({ data: entries }, { status: 200 });
}
