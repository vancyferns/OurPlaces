/**
 * app/api/setup/permissions/route.ts
 *
 * Server-side API to fix Directus permissions on demand.
 * POST /api/setup/permissions — triggers the full permission setup.
 * GET /api/setup/permissions  — shows current status.
 *
 * Protected by DIRECTUS_ADMIN_TOKEN in the environment.
 */

import { NextResponse } from "next/server";
import {
  createDirectus,
  rest,
  staticToken,
  readRoles,
  createRole,
  readPolicies,
  createPolicy,
  readPermissions,
  createPermission,
  createField,
} from "@directus/sdk";

const DIRECTUS_URL = process.env.NEXT_PUBLIC_DIRECTUS_URL ?? "http://localhost:8055";
const ADMIN_TOKEN = process.env.DIRECTUS_ADMIN_TOKEN ?? "";

function getAdminClient() {
  return createDirectus(DIRECTUS_URL).with(staticToken(ADMIN_TOKEN)).with(rest());
}

// ── GET — health / status ─────────────────────────────────────────────────────

export async function GET() {
  if (!ADMIN_TOKEN) {
    return NextResponse.json({ error: "DIRECTUS_ADMIN_TOKEN not set" }, { status: 500 });
  }

  try {
    const client = getAdminClient();

    // Check connectivity
    const ping = await fetch(`${DIRECTUS_URL}/server/ping`);
    if (!ping.ok) {
      return NextResponse.json({ error: "Directus unreachable" }, { status: 502 });
    }

    // List roles
    const rolesRaw = await client.request(readRoles({ fields: ["id", "name"] }));
    const roles = rolesRaw as { id: string; name: string }[];
    const memberRole = roles.find(
      (r) => r.name.toLowerCase() === "member" || r.name.toLowerCase() === "user"
    );

    // List permissions for member policy
    let permissions: unknown[] = [];
    if (memberRole) {
      const policies = (await client.request(
        readPolicies({ fields: ["id", "name", "roles"] })
      )) as { id: string; name: string; roles?: string[] }[];
      const memberPolicy = policies.find((p) =>
        (p.roles ?? []).includes(memberRole.id)
      );
      if (memberPolicy) {
        permissions = await client.request(
          readPermissions({
            filter: { policy: { _eq: memberPolicy.id } },
            limit: -1,
            fields: ["id", "collection", "action"],
          })
        );
      }
    }

    return NextResponse.json({
      directusUrl: DIRECTUS_URL,
      roles: roles.map((r) => ({ id: r.id, name: r.name })),
      memberRole: memberRole ?? null,
      permissionCount: permissions.length,
      permissions,
    });
  } catch (err: unknown) {
    const msg = (err as { errors?: { message: string }[] })?.errors?.[0]?.message
      ?? (err as Error)?.message
      ?? "Unknown error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

// ── POST — run full fix ───────────────────────────────────────────────────────

export async function POST() {
  if (!ADMIN_TOKEN) {
    return NextResponse.json(
      { error: "DIRECTUS_ADMIN_TOKEN not set in environment" },
      { status: 500 }
    );
  }

  const log: string[] = [];
  const client = getAdminClient();

  async function safe(label: string, fn: () => Promise<unknown>) {
    try {
      const r = await fn();
      log.push(`✅ ${label}`);
      return r;
    } catch (err: unknown) {
      const msg = (err as { errors?: { message: string }[] })?.errors?.[0]?.message
        ?? (err as Error)?.message ?? "";
      if (
        msg.includes("already exists") ||
        msg.includes("duplicate") ||
        msg.includes("UNIQUE") ||
        msg.includes("already been created")
      ) {
        log.push(`⚠️  ${label} — already exists`);
        return null;
      }
      log.push(`❌ ${label}: ${msg}`);
      throw err;
    }
  }

  try {
    // Check Directus reachable
    const ping = await fetch(`${DIRECTUS_URL}/server/ping`);
    if (!ping.ok) throw new Error(`Directus unreachable (HTTP ${ping.status})`);

    // ── Role ──────────────────────────────────────────────────────────────
    let memberRole: { id: string; name: string } | undefined;
    const rolesRaw2 = await client.request(readRoles({ fields: ["id", "name"] }));
    const roles2 = rolesRaw2 as { id: string; name: string }[];
    memberRole = roles2.find(
      (r) => r.name.toLowerCase() === "member" || r.name.toLowerCase() === "user"
    );
    if (!memberRole) {
      memberRole = await client.request(
        createRole({ name: "Member", icon: "person" } as Parameters<typeof createRole>[0])
      ) as { id: string; name: string };
      log.push(`✅ Created "Member" role`);
    } else {
      log.push(`✅ Found role "${memberRole.name}"`);
    }
    const roleId = memberRole.id;

    // ── Policy ────────────────────────────────────────────────────────────
    let policy: { id: string; name: string } | undefined;
    const policiesRaw = await client.request(readPolicies({ fields: ["id", "name", "roles"] }));
    const policies2 = policiesRaw as { id: string; name: string; roles?: string[] }[];
    policy = policies2.find((p) => (p.roles ?? []).includes(roleId));
    if (!policy) {
      policy = await client.request(
        createPolicy({
          name: "Member Access",
          icon: "verified_user",
          admin_access: false,
          app_access: true,
          roles: [roleId],
        } as Parameters<typeof createPolicy>[0])
      ) as { id: string; name: string };
      log.push(`✅ Created "Member Access" policy`);
    } else {
      log.push(`✅ Found policy "${policy.name}"`);
    }
    const policyId = policy.id;

    // Load existing perms
    const existingRaw = await client.request(
      readPermissions({
        filter: { policy: { _eq: policyId } },
        limit: -1,
        fields: ["id", "collection", "action"],
      })
    );
    const existing = existingRaw as { id: string; collection: string; action: string }[];
    const has = (col: string, act: string) =>
      existing.some((p) => p.collection === col && p.action === act);

    // ── Permissions ───────────────────────────────────────────────────────
    const permsToCreate: Array<{
      collection: string;
      action: string;
      fields?: string;
    }> = [
      { collection: "memories", action: "read", fields: "*" },
      { collection: "memories", action: "create", fields: "*" },
      { collection: "memories", action: "update", fields: "*" },
      { collection: "memories", action: "delete", fields: "*" },
      { collection: "thread_entries", action: "read", fields: "*" },
      { collection: "thread_entries", action: "create", fields: "*" },
      { collection: "thread_entries", action: "update", fields: "*" },
      { collection: "thread_entries", action: "delete", fields: "*" },
      { collection: "directus_files", action: "read", fields: "*" },
      { collection: "directus_files", action: "create", fields: "*" },
      { collection: "directus_files", action: "update", fields: "*" },
      {
        collection: "directus_users",
        action: "read",
        fields: "id,first_name,last_name,email,avatar",
      },
      { collection: "memory_capsules", action: "read", fields: "*" },
      { collection: "memory_capsules", action: "create", fields: "*" },
      { collection: "memory_capsules", action: "update", fields: "*" },
      { collection: "friendships", action: "read", fields: "*" },
      { collection: "friendships", action: "create", fields: "*" },
      { collection: "friendships", action: "update", fields: "*" },
    ];

    for (const p of permsToCreate) {
      if (!has(p.collection, p.action)) {
        await safe(`${p.collection}:${p.action}`, () =>
          client.request(
            createPermission({
              policy: policyId,
              collection: p.collection,
              action: p.action,
              fields: p.fields ? [p.fields] : ["*"],
            } as Parameters<typeof createPermission>[0])
          )
        );
      } else {
        log.push(`⚠️  ${p.collection}:${p.action} — already exists`);
      }
    }

    // ── Fields ─────────────────────────────────────────────────────────────
    const fieldsToAdd = [
      {
        collection: "thread_entries",
        field: "sticky_color",
        type: "string",
        note: "Sticky note theme color (e.g. 'sand', or '#RRGGBB')",
      },
      {
        collection: "memories",
        field: "memory_color",
        type: "string",
        note: "Memory card/cover theme color",
      },
      {
        collection: "memories",
        field: "status",
        type: "string",
        note: "published | draft | archived",
        defaultValue: "published",
      },
    ];

    for (const f of fieldsToAdd) {
      await safe(`field ${f.collection}.${f.field}`, () =>
        client.request(
          createField(f.collection, {
            field: f.field,
            type: f.type,
            meta: { interface: "input", note: f.note },
            ...(f.defaultValue ? { schema: { default_value: f.defaultValue } } : {}),
          })
        )
      );
    }

    return NextResponse.json({ success: true, log }, { status: 200 });
  } catch (err: unknown) {
    const msg =
      (err as { errors?: { message: string }[] })?.errors?.[0]?.message ??
      (err as Error)?.message ??
      "Unknown error";
    return NextResponse.json({ success: false, log, error: msg }, { status: 500 });
  }
}
