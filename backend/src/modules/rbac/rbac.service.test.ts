import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  select: vi.fn(),
}));

vi.mock("../../db/index.js", () => ({
  db: { select: mocks.select },
}));

import { createRbacService } from "./rbac.service.js";

function chain(result: unknown) {
  return {
    from: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    innerJoin: vi.fn().mockReturnThis(),
    limit: vi.fn().mockResolvedValue(result),
    then: (resolve: (value: unknown) => unknown, reject?: (error: unknown) => unknown) =>
      Promise.resolve(result).then(resolve, reject),
  };
}

describe("RBAC Service", () => {
  const service = createRbacService({ select: mocks.select } as never);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns null for a missing or inactive user", async () => {
    mocks.select.mockReturnValueOnce(chain([]));

    expect(await service.getUserAccess("missing-user")).toBeNull();
    expect(mocks.select).toHaveBeenCalledTimes(1);
  });

  it("loads roles and deduplicated permissions for an active user", async () => {
    mocks.select
      .mockReturnValueOnce(chain([{ id: "user-1", email: "admin@example.com", isActive: true }]))
      .mockReturnValueOnce(chain([{ name: "ADMIN" }, { name: "ADMIN" }]))
      .mockReturnValueOnce(
        chain([
          { name: "departments:read" },
          { name: "departments:read" },
          { name: "employees:create" },
        ]),
      );

    const access = await service.getUserAccess("user-1");

    expect(access).toEqual({
      id: "user-1",
      email: "admin@example.com",
      roles: ["ADMIN"],
      permissions: ["departments:read", "employees:create"],
    });
  });

  it("checks permissions from the loaded access object", () => {
    const user = {
      id: "user-1",
      email: "admin@example.com",
      roles: ["EMPLOYEE"],
      permissions: ["departments:read"],
    };

    expect(service.hasPermission(user, "departments:read")).toBe(true);
    expect(service.hasPermission(user, "departments:delete")).toBe(false);
  });
});
