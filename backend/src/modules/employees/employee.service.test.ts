import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../db/index.js", () => ({
  db: {},
}));

import { createEmployeeService } from "./employee.service.js";

const employee = {
  id: "7f2f9e7c-7ef4-4f1c-a64f-50e19c6fd3c1",
  employeeNumber: "EMP-001",
  firstName: "Sara",
  lastName: "Ali",
  email: "sara@example.com",
};

function createDatabaseMock() {
  const returning = vi.fn();
  const offset = vi.fn();
  const limit = vi.fn();
  const orderBy = vi.fn();
  const where = vi.fn();
  const from = vi.fn();
  const values = vi.fn();
  const set = vi.fn();

  const database = {
    select: vi.fn(() => ({ from })),
    insert: vi.fn(() => ({ values })),
    update: vi.fn(() => ({ set })),
    delete: vi.fn(() => ({ where })),
  };

  return { database, returning, offset, limit, orderBy, where, from, values, set };
}

describe("Employee Service", () => {
  let mocks: ReturnType<typeof createDatabaseMock>;
  let service: ReturnType<typeof createEmployeeService>;

  beforeEach(() => {
    vi.clearAllMocks();
    mocks = createDatabaseMock();
    service = createEmployeeService(mocks.database as never);
  });

  describe("list", () => {
    it("returns paginated employees and metadata", async () => {
      const countWhere = vi.fn().mockResolvedValue([{ total: 1 }]);
      const dataOffset = vi.fn().mockResolvedValue([employee]);
      const dataLimit = vi.fn(() => ({ offset: dataOffset }));
      const dataOrderBy = vi.fn(() => ({ limit: dataLimit }));
      const dataWhere = vi.fn(() => ({ orderBy: dataOrderBy }));

      mocks.from
        .mockReturnValueOnce({ where: countWhere })
        .mockReturnValueOnce({ where: dataWhere });

      const result = await service.list({ page: 1, limit: 10 });

      expect(result).toEqual({
        data: [employee],
        meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
      });
      expect(dataOffset).toHaveBeenCalledWith(0);
    });
  });

  describe("getById", () => {
    it("returns an employee when found", async () => {
      const limit = vi.fn().mockResolvedValue([employee]);
      const where = vi.fn(() => ({ limit }));
      mocks.from.mockReturnValue({ where });

      await expect(service.getById(employee.id)).resolves.toEqual(employee);
    });

    it("returns null when the employee does not exist", async () => {
      const limit = vi.fn().mockResolvedValue([]);
      const where = vi.fn(() => ({ limit }));
      mocks.from.mockReturnValue({ where });

      await expect(service.getById("missing-id")).resolves.toBeNull();
    });
  });

  describe("getByUserId", () => {
    it("returns the employee linked to a user", async () => {
      const limit = vi.fn().mockResolvedValue([employee]);
      const where = vi.fn(() => ({ limit }));
      mocks.from.mockReturnValue({ where });

      await expect(service.getByUserId("user-1")).resolves.toEqual(employee);
    });

    it("returns null when the user has no employee record", async () => {
      const limit = vi.fn().mockResolvedValue([]);
      const where = vi.fn(() => ({ limit }));
      mocks.from.mockReturnValue({ where });

      await expect(service.getByUserId("missing-user")).resolves.toBeNull();
    });
  });

  describe("create", () => {
    it("creates and returns an employee", async () => {
      const returning = vi.fn().mockResolvedValue([employee]);
      const values = vi.fn(() => ({ returning }));
      mocks.database.insert.mockReturnValue({ values } as never);

      await expect(
        service.create({
          employeeNumber: "EMP-001",
          firstName: "Sara",
          lastName: "Ali",
          email: "sara@example.com",
          departmentId: "d0b1d0c0-0000-4000-8000-000000000001",
          jobTitleId: "d0b1d0c0-0000-4000-8000-000000000002",
          hireDate: "2026-01-15",
          employmentStatus: "ACTIVE",
        }),
      ).resolves.toEqual(employee);
    });
  });

  describe("update", () => {
    it("updates and returns an employee", async () => {
      const returning = vi.fn().mockResolvedValue([employee]);
      const where = vi.fn(() => ({ returning }));
      const set = vi.fn(() => ({ where }));
      mocks.database.update.mockReturnValue({ set } as never);

      await expect(service.update(employee.id, { firstName: "Sara" })).resolves.toEqual(employee);
      expect(set).toHaveBeenCalledWith(
        expect.objectContaining({ firstName: "Sara", updatedAt: expect.any(Date) }),
      );
    });
  });

  describe("remove", () => {
    it("deletes and returns the employee ID", async () => {
      const returning = vi.fn().mockResolvedValue([{ id: employee.id }]);
      const where = vi.fn(() => ({ returning }));
      mocks.database.delete.mockReturnValue({ where } as never);

      await expect(service.remove(employee.id)).resolves.toEqual({ id: employee.id });
    });

    it("returns null when the employee does not exist", async () => {
      const returning = vi.fn().mockResolvedValue([]);
      const where = vi.fn(() => ({ returning }));
      mocks.database.delete.mockReturnValue({ where } as never);

      await expect(service.remove("missing-id")).resolves.toBeNull();
    });
  });
});
