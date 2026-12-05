import { NextRequest, NextResponse } from "next/server";
import { createDirectus, rest, staticToken, createUser, readRoles } from "@directus/sdk";
import {
  getStore,
  hashPassword,
  makeId,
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
    const body = (await request.json()) as {
      email?: string;
      password?: string;
      first_name?: string;
      last_name?: string;
    };
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const firstName = typeof body.first_name === "string" ? body.first_name.trim() : "";
    const lastName = typeof body.last_name === "string" ? body.last_name.trim() : "";

    if (!email || !password || !firstName || !lastName) {
      return NextResponse.json({ error: "All fields are required" }, { status: 400 });
    }

    const directusUrl = process.env.NEXT_PUBLIC_DIRECTUS_URL?.trim();
    const adminToken = process.env.DIRECTUS_ADMIN_TOKEN?.trim();

    if (!directusUrl || !adminToken || adminToken === "your_directus_admin_token_here") {
      const store = getStore();
      const exists = Array.from(store.users.values()).some(
        (u) => u.email.toLowerCase() === email
      );
      if (exists) {
        return NextResponse.json(
          { error: "An account with this email already exists" },
          { status: 409 }
        );
      }

      const id = makeId("user");
      const user = {
        id,
        first_name: firstName,
        last_name: lastName,
        email,
        avatar: null,
        password_hash: hashPassword(password),
      };
      store.users.set(id, user);

      const token = signSessionToken(id);
      const res = NextResponse.json(
        { success: true, user: toPublicUser(user), token },
        { status: 201 }
      );
      res.cookies.set(SESSION_COOKIE_NAME, token, {
        httpOnly: true,
        secure: true,
        sameSite: "none",
        partitioned: true,
        path: "/",
        maxAge: 7 * 24 * 60 * 60,
      });
      return res;
    }

    // External Directus mode
    const adminClient = createDirectus(directusUrl)
      .with(staticToken(adminToken))
      .with(rest());

    let roleId: string | undefined;
    try {
      const roles = await adminClient.request(readRoles({ fields: ["id", "name"] }));
      const matchedRole =
        roles.find((r) => r.name.toLowerCase() === "member" || r.name.toLowerCase() === "user") ||
        roles.find((r) => r.name !== "Administrator");
      roleId = matchedRole?.id;
    } catch {
      // Proceed without explicit role ID
    }

    await adminClient.request(
      createUser({
        email,
        password,
        first_name: firstName,
        last_name: lastName,
        ...(roleId ? { role: roleId } : {}),
      })
    );

    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error: unknown) {
    const errObj = error as { errors?: { message?: string }[] };
    const message =
      errObj?.errors?.[0]?.message || "Failed to create user. Email may already be in use.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
