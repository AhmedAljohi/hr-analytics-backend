import Fastify, { type FastifyInstance } from "fastify";
import cookie from "@fastify/cookie";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  loginUser: vi.fn(),
  authUser: undefined as unknown,
}));

vi.mock("./auth.service.js", () => ({
  loginUser: mocks.loginUser,
}));

vi.mock("../rbac/rbac.guard.js", () => ({
  authenticate: async (request: { authUser: unknown }) => {
    request.authUser = mocks.authUser;
  },
  requirePermission: () => async () => {},
}));

import { authRoutes } from "./auth.routes.js";

describe("Auth Routes", () => {
  let app: FastifyInstance;

  beforeEach(async () => {
    vi.clearAllMocks();
    mocks.authUser = undefined;
    app = Fastify();
    await app.register(cookie);
    await app.register(authRoutes, { prefix: "/auth" });
  });

  afterEach(async () => {
    await app.close();
  });

  it("returns 400 for an invalid login payload", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/auth/login",
      payload: { email: "not-an-email", password: "" },
    });

    expect(response.statusCode).toBe(400);
    expect(response.json().error.code).toBe("VALIDATION_ERROR");
    expect(mocks.loginUser).not.toHaveBeenCalled();
  });

  it("returns 401 for invalid credentials", async () => {
    mocks.loginUser.mockResolvedValue({ status: "invalid" });

    const response = await app.inject({
      method: "POST",
      url: "/auth/login",
      payload: { email: "admin@example.com", password: "wrong" },
    });

    expect(response.statusCode).toBe(401);
    expect(response.json().error.code).toBe("INVALID_CREDENTIALS");
  });

  it("returns 403 for an inactive account", async () => {
    mocks.loginUser.mockResolvedValue({ status: "inactive" });

    const response = await app.inject({
      method: "POST",
      url: "/auth/login",
      payload: { email: "admin@example.com", password: "Secret123!" },
    });

    expect(response.statusCode).toBe(403);
    expect(response.json().error.code).toBe("ACCOUNT_INACTIVE");
  });

  it("sets an HttpOnly cookie and returns only the user on a successful login", async () => {
    const user = { id: "user-1", email: "admin@example.com", roles: ["ADMIN"], permissions: [] };
    mocks.loginUser.mockResolvedValue({
      status: "success",
      data: { accessToken: "signed.jwt.token", user },
    });

    const response = await app.inject({
      method: "POST",
      url: "/auth/login",
      payload: { email: "ADMIN@Example.com", password: "Secret123!" },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ data: { user } });

    const setCookie = response.headers["set-cookie"];
    expect(setCookie).toBeDefined();
    expect(setCookie).toContain("hr_access_token=signed.jwt.token");
    expect(setCookie).toContain("HttpOnly");
    expect(setCookie).toContain("SameSite=Lax");
    expect(setCookie).toContain("Path=/");
  });

  it("clears the cookie on logout", async () => {
    const response = await app.inject({ method: "POST", url: "/auth/logout" });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ data: { message: "Logged out" } });
    expect(response.headers["set-cookie"]).toContain("hr_access_token=");
    expect(response.headers["set-cookie"]).toContain("Max-Age=0");
  });

  it("returns the authenticated user from /me", async () => {
    const user = { id: "user-1", email: "admin@example.com", roles: ["ADMIN"], permissions: [] };
    mocks.authUser = user;

    const response = await app.inject("/auth/me");

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ data: user });
  });
});
