import { NextResponse } from "next/server";
import { createDirectus, rest, staticToken, createUser, readRoles } from "@directus/sdk";

export async function POST(request: Request) {
  try {
    const { email, password, first_name, last_name } = await request.json();

    if (!email || !password || !first_name || !last_name) {
      return NextResponse.json(
        { error: "All fields are required" },
        { status: 400 }
      );
    }

    const directusUrl = process.env.NEXT_PUBLIC_DIRECTUS_URL || "http://localhost:8055";
    const adminToken = process.env.DIRECTUS_ADMIN_TOKEN;

    if (!adminToken || adminToken === "your_directus_admin_token_here") {
      return NextResponse.json(
        { error: "Admin token not configured. Please log in to Directus (http://localhost:8055), set a static token on your administrator user profile, and add it as DIRECTUS_ADMIN_TOKEN in your .env file." },
        { status: 500 }
      );
    }

    // Initialize admin client to perform user creation
    const adminClient = createDirectus(directusUrl)
      .with(staticToken(adminToken))
      .with(rest());

    // Retrieve all roles to find the default "Member" or non-admin role
    let roleId: string | undefined;
    try {
      const roles = await adminClient.request(readRoles({ fields: ["id", "name"] }));
      // Match "Member" or "User" first, otherwise pick any non-Administrator role
      const matchedRole =
        roles.find((r) => r.name.toLowerCase() === "member" || r.name.toLowerCase() === "user") ||
        roles.find((r) => r.name !== "Administrator");
      
      roleId = matchedRole?.id;
    } catch (e) {
      console.warn("Could not query roles, attempting signup without explicit role ID:", e);
    }

    // Create the user
    await adminClient.request(
      createUser({
        email,
        password,
        first_name,
        last_name,
        ...(roleId ? { role: roleId } : {}),
      })
    );

    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error: any) {
    console.error("Directus user registration error:", error);
    const message = error?.errors?.[0]?.message || "Failed to create user. Email may already be in use.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
