import Fastify, { type FastifyInstance } from "fastify";
import cookie from "@fastify/cookie";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  verifyAccessToken: vi.fn(),
  getUserAccess: vi.fn(),
}));

vi.mock("../auth/auth.service.js", () => ({
  verifyAccessToken: mocks.verifyAccessToken,
}));

vi.mock("./rbac.service.js", () => ({
  rbacService: {
    getUserAccess: mocks.getUserAccess,
    hasPermission: (user: { permissions?: string[] } | undefined, permission: string) =>
      user?.permissions?.includes(permission) ?? false,
  },
}));

import { authenticate, requirePermission } from "./rbac.guard.js";

describe("RBAC Guards", () => {
  let app: FastifyInstance;

  beforeEach(async () => {
    vi.clearAllMocks();
    app = Fastify();
    await app.register(cookie);
    app.get(
      "/protected",
      { preHandler: [authenticate, requirePermission("departments:read")] },
      async (request) => ({ data: request.authUser }),
    );
  });

  afterEach(async () => {
    await app.close();
  });

  it("returns 401 when no auth cookie is provided", async () => {
    const response = await app.inject("/protected");

    expect(response.statusCode).toBe(401);
    expect(response.json().error.code).toBe("UNAUTHORIZED");
  });

  it("returns 401 for an invalid or expired token", async () => {
    mocks.verifyAccessToken.mockResolvedValue(null);

    const response = await app.inject({
      url: "/protected",
      headers: { cookie: "hr_access_token=invalid-token" },
    });

    expect(response.statusCode).toBe(401);
    expect(mocks.getUserAccess).not.toHaveBeenCalled();
  });

  it("returns 401 when the token user is no longer active", async () => {
    mocks.verifyAccessToken.mockResolvedValue("user-1");
    mocks.getUserAccess.mockResolvedValue(null);

    const response = await app.inject({
      url: "/protected",
      headers: { cookie: "hr_access_token=valid-token" },
    });

    expect(response.statusCode).toBe(401);
  });

  it("returns 403 when the user lacks the required permission", async () => {
    mocks.verifyAccessToken.mockResolvedValue("user-1");
    mocks.getUserAccess.mockResolvedValue({
      id: "user-1",
      email: "employee@example.com",
      roles: ["EMPLOYEE"],
      permissions: ["employees:read_self"],
    });

    const response = await app.inject({
      url: "/protected",
      headers: { cookie: "hr_access_token=valid-token" },
    });

    expect(response.statusCode).toBe(403);
    expect(response.json().error.code).toBe("FORBIDDEN");
  });

  it("allows the request and exposes authUser when permission is present", async () => {
    mocks.verifyAccessToken.mockResolvedValue("user-1");
    const user = {
      id: "user-1",
      email: "admin@example.com",
      roles: ["ADMIN"],
      permissions: ["departments:read"],
    };
    mocks.getUserAccess.mockResolvedValue(user);

    const response = await app.inject({
      url: "/protected",
      headers: { cookie: "hr_access_token=valid-token" },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().data).toEqual(user);
  });

  it("still accepts a Bearer token for non-browser clients", async () => {
    mocks.verifyAccessToken.mockResolvedValue("user-1");
    mocks.getUserAccess.mockResolvedValue({
      id: "user-1",
      email: "admin@example.com",
      roles: ["ADMIN"],
      permissions: ["departments:read"],
    });

    const response = await app.inject({
      url: "/protected",
      headers: { authorization: "Bearer valid-token" },
    });

    expect(response.statusCode).toBe(200);
    expect(mocks.verifyAccessToken).toHaveBeenCalledWith("valid-token");
  });
});
