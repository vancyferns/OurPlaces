/**
 * fix-directus-permissions.mjs
 *
 * Fixes the "memory can't be accessed after creating" error by ensuring the
 * authenticated-user policy allows members to CRUD their own data.
 *
 * Usage:  node fix-directus-permissions.mjs
 *
 * What this does:
 *  1. Finds or creates a "Member" role
 *  2. Finds or creates an "Authenticated Users" policy attached to that role
 *  3. Sets FULL read/write permissions on:
 *       - memories         (own items + items where they're tagged)
 *       - thread_entries   (own items inside memories they can see)
 *       - directus_files   (so uploads & avatars work)
 *       - directus_users   (read-only, so names/avatars show)
 */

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
  updatePermission,
  deletePermission,
} from "@directus/sdk";

const DIRECTUS_URL =
  process.env.NEXT_PUBLIC_DIRECTUS_URL || "http://localhost:8055";
const ADMIN_TOKEN =
  process.env.DIRECTUS_ADMIN_TOKEN || "your_directus_admin_token_here";

const client = createDirectus(DIRECTUS_URL)
  .with(staticToken(ADMIN_TOKEN))
  .with(rest());

// ─── Helpers ──────────────────────────────────────────────────────────────────

async function safeRequest(label, fn) {
  try {
    const result = await fn();
    console.log(`  ✅ ${label}`);
    return result;
  } catch (err) {
    const msg = err?.errors?.[0]?.message ?? err?.message ?? String(err);
    // Ignore "already exists" type errors
    if (
      msg.includes("already exists") ||
      msg.includes("duplicate") ||
      msg.includes("UNIQUE")
    ) {
      console.log(`  ⚠️  ${label} — already exists, skipping`);
      return null;
    }
    console.error(`  ❌ ${label} FAILED: ${msg}`);
    throw err;
  }
}

// ─── Main ─────────────────────────────────────────────────────────────────────

async function main() {
  console.log(`\n🔧  Connecting to Directus at ${DIRECTUS_URL}…\n`);

  // ── Verify connectivity ────────────────────────────────────────────────────
  try {
    const ping = await fetch(`${DIRECTUS_URL}/server/ping`);
    if (!ping.ok) throw new Error(`HTTP ${ping.status}`);
    console.log("✅  Directus is reachable\n");
  } catch (e) {
    console.error(
      `❌  Cannot reach Directus at ${DIRECTUS_URL}.\n   Make sure Docker / Directus is running first.\n   Error: ${e.message}\n`
    );
    process.exit(1);
  }

  // ── Step 1: Find or create "Member" role ──────────────────────────────────
  console.log("Step 1 — Roles");
  let memberRole;
  try {
    const roles = await client.request(readRoles({ fields: ["id", "name"] }));
    memberRole = roles.find(
      (r) =>
        r.name.toLowerCase() === "member" || r.name.toLowerCase() === "user"
    );
    if (memberRole) {
      console.log(`  ✅ Found existing role: "${memberRole.name}" (${memberRole.id})`);
    } else {
      memberRole = await client.request(
        createRole({ name: "Member", icon: "person", description: "Standard app user" })
      );
      console.log(`  ✅ Created "Member" role (${memberRole.id})`);
    }
  } catch (e) {
    console.error("  ❌ Failed to query/create roles:", e?.errors?.[0]?.message ?? e.message);
    process.exit(1);
  }

  const roleId = memberRole.id;

  // ── Step 2: Find or create policy for this role ───────────────────────────
  console.log("\nStep 2 — Policies");
  let policy;
  try {
    const policies = await client.request(
      readPolicies({ fields: ["id", "name", "roles"] })
    );
    policy = policies.find(
      (p) =>
        (p.roles ?? []).includes(roleId) ||
        p.name.toLowerCase().includes("member") ||
        p.name.toLowerCase().includes("authenticated")
    );

    if (policy) {
      console.log(`  ✅ Found existing policy: "${policy.name}" (${policy.id})`);
    } else {
      policy = await client.request(
        createPolicy({
          name: "Member Access",
          icon: "verified_user",
          description: "Default access policy for members",
          enforce_tfa: false,
          admin_access: false,
          app_access: true,
          roles: [roleId],
        })
      );
      console.log(`  ✅ Created "Member Access" policy (${policy.id})`);
    }
  } catch (e) {
    console.error("  ❌ Failed to query/create policy:", e?.errors?.[0]?.message ?? e.message);
    process.exit(1);
  }

  const policyId = policy.id;

  // ── Step 3: Set up permissions ─────────────────────────────────────────────
  console.log("\nStep 3 — Permissions");

  // Load existing permissions for this policy to avoid duplication
  let existingPerms = [];
  try {
    existingPerms = await client.request(
      readPermissions({
        filter: { policy: { _eq: policyId } },
        limit: -1,
        fields: ["id", "collection", "action"],
      })
    );
    console.log(`  Found ${existingPerms.length} existing permissions for this policy`);
  } catch (e) {
    console.warn("  ⚠️  Could not read existing permissions:", e?.errors?.[0]?.message ?? e.message);
  }

  function hasPermission(collection, action) {
    return existingPerms.some(
      (p) => p.collection === collection && p.action === action
    );
  }

  // Helper: create permission only if it doesn't exist
  async function ensurePermission(collection, action, permData = {}) {
    if (hasPermission(collection, action)) {
      console.log(`  ⚠️  ${collection}:${action} — already exists, skipping`);
      return;
    }
    await safeRequest(`${collection}:${action}`, () =>
      client.request(
        createPermission({
          policy: policyId,
          collection,
          action,
          ...permData,
        })
      )
    );
  }

  // ── memories ──────────────────────────────────────────────────────────────
  console.log("\n  ── memories ──");

  // READ: own memories OR memories where user is tagged
  await ensurePermission("memories", "read", {
    fields: ["*"],
    // No filter = can read ALL memories (collaborators see everything)
    // If you want "only own", use: _or: [{created_by: {_eq: "$CURRENT_USER"}}, ...]
  });

  // CREATE: any authenticated member can create memories
  await ensurePermission("memories", "create", {
    fields: ["*"],
  });

  // UPDATE: only the creator can update their own memory
  await ensurePermission("memories", "update", {
    fields: ["*"],
    _and: [{ created_by: { _eq: "$CURRENT_USER" } }],
  });

  // DELETE: only the creator can delete
  await ensurePermission("memories", "delete", {
    fields: ["*"],
    _and: [{ created_by: { _eq: "$CURRENT_USER" } }],
  });

  // ── thread_entries ─────────────────────────────────────────────────────────
  console.log("\n  ── thread_entries ──");

  await ensurePermission("thread_entries", "read", {
    fields: ["*"],
  });

  await ensurePermission("thread_entries", "create", {
    fields: ["*"],
  });

  await ensurePermission("thread_entries", "update", {
    fields: ["*"],
    _and: [{ created_by: { _eq: "$CURRENT_USER" } }],
  });

  await ensurePermission("thread_entries", "delete", {
    fields: ["*"],
    _and: [{ created_by: { _eq: "$CURRENT_USER" } }],
  });

  // ── directus_files ─────────────────────────────────────────────────────────
  console.log("\n  ── directus_files ──");

  await ensurePermission("directus_files", "read", { fields: ["*"] });
  await ensurePermission("directus_files", "create", { fields: ["*"] });
  await ensurePermission("directus_files", "update", {
    fields: ["*"],
    _and: [{ uploaded_by: { _eq: "$CURRENT_USER" } }],
  });

  // ── directus_users (read-only for showing names/avatars) ──────────────────
  console.log("\n  ── directus_users ──");

  await ensurePermission("directus_users", "read", {
    fields: ["id", "first_name", "last_name", "email", "avatar"],
  });

  // ── memory_capsules ────────────────────────────────────────────────────────
  console.log("\n  ── memory_capsules ──");

  await ensurePermission("memory_capsules", "read", { fields: ["*"] });
  await ensurePermission("memory_capsules", "create", { fields: ["*"] });
  await ensurePermission("memory_capsules", "update", {
    fields: ["*"],
    _and: [{ user_created: { _eq: "$CURRENT_USER" } }],
  });

  // ── friendships ────────────────────────────────────────────────────────────
  console.log("\n  ── friendships ──");

  await ensurePermission("friendships", "read", {
    fields: ["*"],
    _or: [
      { requester: { _eq: "$CURRENT_USER" } },
      { recipient: { _eq: "$CURRENT_USER" } },
    ],
  });
  await ensurePermission("friendships", "create", { fields: ["*"] });
  await ensurePermission("friendships", "update", {
    fields: ["*"],
    _or: [
      { requester: { _eq: "$CURRENT_USER" } },
      { recipient: { _eq: "$CURRENT_USER" } },
    ],
  });

  // ── Also add sticky_color field to thread_entries if missing ───────────────
  console.log("\nStep 4 — Ensure sticky_color field exists on thread_entries");
  try {
    const { createField } = await import("@directus/sdk");
    await safeRequest("thread_entries.sticky_color field", () =>
      client.request(
        createField("thread_entries", {
          field: "sticky_color",
          type: "string",
          meta: {
            interface: "input",
            note: "Sticky note/entry theme color (e.g. 'sand', 'mint', or '#RRGGBB')",
          },
        })
      )
    );
  } catch (e) {
    // Field might already exist — that's fine
    const msg = e?.errors?.[0]?.message ?? e?.message ?? "";
    if (!msg.toLowerCase().includes("already exists") && !msg.includes("duplicate")) {
      console.warn("  ⚠️  Could not ensure sticky_color field:", msg);
    }
  }

  // ── Also ensure memory_color on memories ──────────────────────────────────
  console.log("\nStep 5 — Ensure memory_color and status fields on memories");
  try {
    const { createField } = await import("@directus/sdk");

    await safeRequest("memories.memory_color field", () =>
      client.request(
        createField("memories", {
          field: "memory_color",
          type: "string",
          meta: {
            interface: "input",
            note: "Optional color for the memory card/cover theme",
          },
        })
      )
    );

    await safeRequest("memories.status field", () =>
      client.request(
        createField("memories", {
          field: "status",
          type: "string",
          meta: {
            interface: "select-dropdown",
            options: {
              choices: [
                { text: "Published", value: "published" },
                { text: "Draft", value: "draft" },
                { text: "Archived", value: "archived" },
              ],
            },
          },
          schema: { default_value: "published" },
        })
      )
    );
  } catch (e) {
    const msg = e?.errors?.[0]?.message ?? e?.message ?? "";
    if (!msg.toLowerCase().includes("already exists") && !msg.includes("duplicate")) {
      console.warn("  ⚠️  Field creation warning:", msg);
    }
  }

  console.log(`
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
✅  Permissions setup complete!

Summary of what was configured:
  Role:    Member (${roleId})
  Policy:  ${policy.name} (${policyId})
  
  memories:       read(all), create, update(own), delete(own)
  thread_entries: read(all), create, update(own), delete(own)
  directus_files: read(all), create, update(own)
  directus_users: read (id, name, email, avatar)
  memory_capsules: read(all), create, update(own)
  friendships:    read(own), create, update(own)

New users created via /api/auth/register will be assigned
the Member role and inherit these permissions.

Next step: refresh your app and try creating/viewing a memory.
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
`);
}

main().catch((e) => {
  console.error("\n💥 Fatal error:", e?.errors?.[0]?.message ?? e?.message ?? e);
  process.exit(1);
});
