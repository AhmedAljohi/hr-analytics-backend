import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  select: vi.fn(),
  from: vi.fn(),
  where: vi.fn(),
  limit: vi.fn(),
  getUserAccess: vi.fn(),
}));

vi.mock("../../db/index.js", () => ({
  db: { select: mocks.select },
}));

vi.mock("../rbac/rbac.service.js", () => ({
  rbacService: { getUserAccess: mocks.getUserAccess },
}));

import { hashPassword, loginUser, verifyAccessToken, verifyPassword } from "./auth.service.js";

const access = {
  id: "user-1",
  email: "admin@example.com",
  roles: ["ADMIN"],
  permissions: ["departments:read"],
};

describe("Auth Service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.JWT_SECRET = "test-secret-at-least-16-characters";
    mocks.select.mockReturnValue({ from: mocks.from });
    mocks.from.mockReturnValue({ where: mocks.where });
    mocks.where.mockReturnValue({ limit: mocks.limit });
  });

  it("hashes and verifies passwords", async () => {
    const hash = await hashPassword("Secret123!");
    expect(hash).not.toBe("Secret123!");
    expect(await verifyPassword("Secret123!", hash)).toBe(true);
    expect(await verifyPassword("wrong-password", hash)).toBe(false);
  });

  it("rejects passwords that bcrypt would truncate", async () => {
    await expect(hashPassword("A".repeat(73))).rejects.toThrow("at most 72 bytes");
  });

  it("returns invalid for an unknown email", async () => {
    mocks.limit.mockResolvedValue([]);

    const result = await loginUser({ email: "nobody@example.com", password: "Secret123!" });

    expect(result).toEqual({ status: "invalid" });
    expect(mocks.getUserAccess).not.toHaveBeenCalled();
  });

  it("returns invalid for a wrong password", async () => {
    const hash = await hashPassword("Secret123!");
    mocks.limit.mockResolvedValue([
      { id: "user-1", email: "admin@example.com", passwordHash: hash, isActive: true },
    ]);

    const result = await loginUser({ email: "admin@example.com", password: "wrong-password" });

    expect(result).toEqual({ status: "invalid" });
  });

  it("returns inactive for a user whose account is disabled", async () => {
    const hash = await hashPassword("Secret123!");
    mocks.limit.mockResolvedValue([
      { id: "user-1", email: "admin@example.com", passwordHash: hash, isActive: false },
    ]);

    const result = await loginUser({ email: "admin@example.com", password: "Secret123!" });

    expect(result).toEqual({ status: "inactive" });
  });

  it("returns a signed token and access data on success", async () => {
    const hash = await hashPassword("Secret123!");
    mocks.limit.mockResolvedValue([
      { id: "user-1", email: "admin@example.com", passwordHash: hash, isActive: true },
    ]);
    mocks.getUserAccess.mockResolvedValue(access);

    const result = await loginUser({ email: "ADMIN@example.com", password: "Secret123!" });

    expect(result.status).toBe("success");
    if (result.status === "success") {
      expect(result.data.user).toEqual(access);
      expect(await verifyAccessToken(result.data.accessToken)).toBe("user-1");
    }
    expect(mocks.getUserAccess).toHaveBeenCalledWith("user-1");
  });

  it("surfaces missing JWT configuration as a server fault, not an invalid token", async () => {
    delete process.env.JWT_SECRET;

    await expect(verifyAccessToken("any-token")).rejects.toThrow("JWT_SECRET");
  });

  it("rejects tokens signed with a different secret", async () => {
    process.env.JWT_SECRET = "another-secret-at-least-16-chars";
    const { signAccessToken } = await import("./auth.service.js");
    const token = await signAccessToken("user-1");

    process.env.JWT_SECRET = "test-secret-at-least-16-characters";
    expect(await verifyAccessToken(token)).toBeNull();
  });
});
