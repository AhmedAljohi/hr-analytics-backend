import type { FastifyReply, FastifyRequest } from "fastify";

import { verifyAccessToken } from "../auth/auth.service.js";
import type { PermissionName } from "./rbac.constants.js";
import { rbacService } from "./rbac.service.js";
import type { AuthenticatedUser } from "./rbac.types.js";

declare module "fastify" {
  interface FastifyRequest {
    authUser?: AuthenticatedUser;
  }
}

function unauthorized(reply: FastifyReply) {
  return reply.code(401).send({
    error: { code: "UNAUTHORIZED", message: "Authentication required" },
  });
}

function forbidden(reply: FastifyReply) {
  return reply.code(403).send({
    error: { code: "FORBIDDEN", message: "Insufficient permissions" },
  });
}

export async function authenticate(request: FastifyRequest, reply: FastifyReply) {
  const authorization = request.headers.authorization;
  if (!authorization?.startsWith("Bearer ")) {
    return unauthorized(reply);
  }

  const token = authorization.slice("Bearer ".length).trim();
  if (!token) {
    return unauthorized(reply);
  }

  const userId = await verifyAccessToken(token);
  if (!userId) {
    return unauthorized(reply);
  }

  const user = await rbacService.getUserAccess(userId);
  if (!user) {
    return unauthorized(reply);
  }

  request.authUser = user;
}

export function requirePermission(permission: PermissionName) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    if (!request.authUser) {
      return unauthorized(reply);
    }

    if (!rbacService.hasPermission(request.authUser, permission)) {
      return forbidden(reply);
    }
  };
}
