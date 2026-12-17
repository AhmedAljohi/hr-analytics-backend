import { eq } from "drizzle-orm";

import { db } from "../../db/index.js";
import { permissions } from "../../db/schema/permissions.js";
import { rolePermissions } from "../../db/schema/role_permissions.js";
import { roles } from "../../db/schema/roles.js";
import { userRoles } from "../../db/schema/user_roles.js";
import { users } from "../../db/schema/users.js";
import type { AuthenticatedUser } from "./rbac.types.js";

export function createRbacService(database: typeof db = db) {
  return {
    async getUserAccess(userId: string): Promise<AuthenticatedUser | null> {
      const [user] = await database
        .select({ id: users.id, email: users.email, isActive: users.isActive })
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);

      if (!user || !user.isActive) {
        return null;
      }

      const roleRows = await database
        .select({ name: roles.name })
        .from(userRoles)
        .innerJoin(roles, eq(roles.id, userRoles.roleId))
        .where(eq(userRoles.userId, userId));

      const permissionRows = await database
        .select({ name: permissions.name })
        .from(userRoles)
        .innerJoin(rolePermissions, eq(rolePermissions.roleId, userRoles.roleId))
        .innerJoin(permissions, eq(permissions.id, rolePermissions.permissionId))
        .where(eq(userRoles.userId, userId));

      return {
        id: user.id,
        email: user.email,
        roles: [...new Set(roleRows.map((row) => row.name))],
        permissions: [...new Set(permissionRows.map((row) => row.name))],
      };
    },

    hasPermission(user: AuthenticatedUser, permission: string): boolean {
      return user.permissions.includes(permission);
    },
  };
}

export const rbacService = createRbacService();
