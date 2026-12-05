import { NextRequest, NextResponse } from "next/server";
import {
  getStore,
  verifyPassword,
  signSessionToken,
  toPublicUser,
  verifyMutationOrigin,
  SESSION_COOKIE_NAME,
} from "@/lib/server-store";

export async function POST(request: NextRequest) {
  if (!verifyMutationOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const body = (await request.json()) as { email?: string; password?: string };
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required" }, { status: 400 });
    }

    const store = getStore();
    const user = Array.from(store.users.values()).find((u) => u.email.toLowerCase() === email);

    if (!user || !verifyPassword(password, user.password_hash)) {
      return NextResponse.json(
        { errors: [{ message: "Invalid email or password" }], error: "Invalid email or password" },
        { status: 401 }
      );
    }

    const token = signSessionToken(user.id);
    const res = NextResponse.json({ user: toPublicUser(user), token }, { status: 200 });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      secure: true,
      sameSite: "none",
      partitioned: true,
      path: "/",
      maxAge: 7 * 24 * 60 * 60,
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }
}
