import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  insert: vi.fn(),
  values: vi.fn(),
  returning: vi.fn(),
  select: vi.fn(),
  from: vi.fn(),
  where: vi.fn(),
  delete: vi.fn(),
  deleteWhere: vi.fn(),
}));

vi.mock("../../db/index.js", () => ({
  db: {
    insert: mocks.insert,
    select: mocks.select,
    where: mocks.where,
    delete: mocks.delete,
  },
}));

import { createDepartment } from "./department.service.js";

describe("Department Service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.select.mockReturnValue({
      from: mocks.from,
    });

    mocks.from.mockReturnValue({
      where: mocks.where,
    });
    mocks.insert.mockReturnValue({
      values: mocks.values,
    });

    mocks.values.mockReturnValue({
      returning: mocks.returning,
    });
    mocks.delete.mockReturnValue({
      where: mocks.deleteWhere,
    });

    mocks.deleteWhere.mockReturnValue({
      returning: mocks.returning,
    });
  });

  describe("getDepartments", () => {
    it("should return all departments", async () => {
      const departments = [
        { id: "1", name: "Engineering" },
        { id: "2", name: "HR" },
      ];

      const select = vi.fn().mockReturnValue({
        from: vi.fn().mockResolvedValue(departments),
      });

      // We'll mock the database select method in the next step.
    });
  });

  describe("createDepartment", () => {
    it("should create a department successfully", async () => {
      const input = {
        name: "Engineering",
        description: "Software Engineering Department",
      };

      const createdDepartment = {
        id: "department-uuid",
        ...input,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mocks.returning.mockResolvedValue([createdDepartment]);

      const result = await createDepartment(input);

      expect(mocks.insert).toHaveBeenCalled();
      expect(mocks.values).toHaveBeenCalledWith(input);
      expect(result).toEqual(createdDepartment);
    });
  });

  describe("getDepartmentById", () => {
    it("should return a department when it exists", async () => {
      const department = {
        id: "department-1",
        name: "Engineering",
      };

      mocks.where.mockResolvedValue([department]);

      const { getDepartmentById } = await import("./department.service.js");

      const result = await getDepartmentById("department-1");

      expect(mocks.where).toHaveBeenCalled();
      expect(result).toEqual(department);
    });

    it("should return null when department does not exist", async () => {
      mocks.where.mockResolvedValue([]);

      const { getDepartmentById } = await import("./department.service.js");

      const result = await getDepartmentById("unknown-id");

      expect(result).toBeNull();
    });
  });
  describe("deleteDepartment", () => {
    it("should delete a department successfully", async () => {
      const deletedDepartment = {
        id: "department-1",
        name: "Engineering",
      };

      mocks.returning.mockResolvedValue([deletedDepartment]);

      const { deleteDepartment } = await import("./department.service.js");

      const result = await deleteDepartment("department-1");

      expect(mocks.delete).toHaveBeenCalled();
      expect(result).toEqual(deletedDepartment);
    });

    it("should return null when department does not exist", async () => {
      mocks.returning.mockResolvedValue([]);

      const { deleteDepartment } = await import("./department.service.js");

      const result = await deleteDepartment("unknown-id");

      expect(result).toBeNull();
    });
  });
});
