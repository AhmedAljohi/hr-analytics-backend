import "dotenv/config";

import { eq } from "drizzle-orm";

import { db, pool } from "./index.js";
import { permissions } from "./schema/permissions.js";
import { rolePermissions } from "./schema/role_permissions.js";
import { roles } from "./schema/roles.js";
import { userRoles } from "./schema/user_roles.js";
import { users } from "./schema/users.js";
import { loginSchema } from "../modules/auth/auth.schema.js";
import { hashPassword } from "../modules/auth/auth.service.js";
import {
  PERMISSION_DEFINITIONS,
  ROLES,
  ROLE_DEFINITIONS,
  ROLE_PERMISSIONS,
} from "../modules/rbac/rbac.constants.js";

async function seed() {
  const rawEmail = process.env.SEED_SUPER_ADMIN_EMAIL?.trim().toLowerCase();
  const rawPassword = process.env.SEED_SUPER_ADMIN_PASSWORD;
  const hasCredentials = Boolean(rawEmail && rawPassword);

  // Validate bootstrap credentials before any database writes so bad config fails fast.
  const credentials = hasCredentials
    ? loginSchema.safeParse({ email: rawEmail, password: rawPassword })
    : null;
  if (hasCredentials && !credentials?.success) {
    throw new Error(
      `Invalid SEED_SUPER_ADMIN_EMAIL/PASSWORD: ${JSON.stringify(credentials?.error.flatten())}`,
    );
  }

  const roleIds = new Map<string, string>();
  for (const definition of ROLE_DEFINITIONS) {
    const [role] = await db
      .insert(roles)
      .values(definition)
      .onConflictDoUpdate({
        target: roles.name,
        set: { description: definition.description },
      })
      .returning({ id: roles.id });
    roleIds.set(definition.name, role.id);
  }

  const permissionIds = new Map<string, string>();
  for (const definition of PERMISSION_DEFINITIONS) {
    const [permission] = await db
      .insert(permissions)
      .values(definition)
      .onConflictDoUpdate({
        target: permissions.name,
        set: {
          resource: definition.resource,
          action: definition.action,
          scope: definition.scope,
          description: definition.description,
        },
      })
      .returning({ id: permissions.id });
    permissionIds.set(definition.name, permission.id);
  }

  // Delete and replace in one transaction: a failed insert must roll back the delete
  // so existing users do not lose their role permissions.
  await db.transaction(async (tx) => {
    for (const [roleName, permissionNames] of Object.entries(ROLE_PERMISSIONS)) {
      const roleId = roleIds.get(roleName);
      if (!roleId) continue;

      await tx.delete(rolePermissions).where(eq(rolePermissions.roleId, roleId));

      const mappings = permissionNames.flatMap((name) => {
        const permissionId = permissionIds.get(name);
        return permissionId ? [{ roleId, permissionId }] : [];
      });

      if (mappings.length > 0) {
        await tx.insert(rolePermissions).values(mappings).onConflictDoNothing();
      }
    }
  });

  console.log(
    `Seeded ${roleIds.size} roles, ${permissionIds.size} permissions, and role mappings.`,
  );

  if (!credentials?.success) {
    console.log("SEED_SUPER_ADMIN_EMAIL/PASSWORD not set; skipped super admin user.");
    return;
  }

  const { email, password } = credentials.data;
  const passwordHash = await hashPassword(password);
  const [user] = await db
    .insert(users)
    .values({ email, passwordHash, isActive: true })
    .onConflictDoUpdate({
      target: users.email,
      set: { passwordHash, isActive: true, updatedAt: new Date() },
    })
    .returning({ id: users.id });

  const superAdminRoleId = roleIds.get(ROLES.SUPER_ADMIN);
  if (!superAdminRoleId) {
    throw new Error("SUPER_ADMIN role was not seeded");
  }

  await db
    .insert(userRoles)
    .values({ userId: user.id, roleId: superAdminRoleId })
    .onConflictDoNothing();

  console.log(`Seeded super admin user: ${email}`);
}

void seed()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
