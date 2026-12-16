import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  select: vi.fn(),
  from: vi.fn(),
  orderBy: vi.fn(),
  where: vi.fn(),
  limit: vi.fn(),
  insert: vi.fn(),
  values: vi.fn(),
  returning: vi.fn(),
  update: vi.fn(),
  set: vi.fn(),
  updateWhere: vi.fn(),
  delete: vi.fn(),
  deleteWhere: vi.fn(),
}));

vi.mock("../../db/index.js", () => ({
  db: {
    select: mocks.select,
    insert: mocks.insert,
    update: mocks.update,
    delete: mocks.delete,
  },
}));

import {
  createDepartment,
  deleteDepartment,
  getDepartmentById,
  getDepartments,
  updateDepartment,
} from "./department.service.js";

describe("Department Service", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mocks.select.mockReturnValue({ from: mocks.from });
    mocks.from.mockReturnValue({ orderBy: mocks.orderBy, where: mocks.where });
    mocks.where.mockReturnValue({ limit: mocks.limit, returning: mocks.returning });
    mocks.limit.mockResolvedValue([]);

    mocks.insert.mockReturnValue({ values: mocks.values });
    mocks.values.mockReturnValue({ returning: mocks.returning });

    mocks.update.mockReturnValue({ set: mocks.set });
    mocks.set.mockReturnValue({ where: mocks.updateWhere });
    mocks.updateWhere.mockReturnValue({ returning: mocks.returning });

    mocks.delete.mockReturnValue({ where: mocks.deleteWhere });
    mocks.deleteWhere.mockReturnValue({ returning: mocks.returning });
  });

  it("returns all departments ordered by creation time", async () => {
    const departments = [
      { id: "1", name_ar: "الهندسة", name_en: "Engineering" },
      { id: "2", name_ar: "الموارد البشرية", name_en: "HR" },
    ];
    mocks.orderBy.mockResolvedValue(departments);

    const result = await getDepartments();

    expect(mocks.select).toHaveBeenCalled();
    expect(mocks.from).toHaveBeenCalled();
    expect(mocks.orderBy).toHaveBeenCalled();
    expect(result).toEqual(departments);
  });

  it("returns a department by id when it exists", async () => {
    const department = { id: "department-1", name_ar: "الهندسة", name_en: "Engineering" };
    mocks.limit.mockResolvedValue([department]);

    const result = await getDepartmentById("department-1");

    expect(mocks.where).toHaveBeenCalled();
    expect(mocks.limit).toHaveBeenCalledWith(1);
    expect(result).toEqual(department);
  });

  it("returns null when department does not exist", async () => {
    mocks.limit.mockResolvedValue([]);

    await expect(getDepartmentById("missing-id")).resolves.toBeNull();
  });

  it("creates a department with bilingual names", async () => {
    const input = {
      name_ar: "الهندسة",
      name_en: "Engineering",
      description: "Software Engineering Department",
    };
    const createdDepartment = { id: "department-uuid", ...input, description: input.description };
    mocks.returning.mockResolvedValue([createdDepartment]);

    const result = await createDepartment(input);

    expect(mocks.insert).toHaveBeenCalled();
    expect(mocks.values).toHaveBeenCalledWith({
      name_ar: "الهندسة",
      name_en: "Engineering",
      description: "Software Engineering Department",
    });
    expect(result).toEqual(createdDepartment);
  });

  it("updates a department and stamps updatedAt", async () => {
    const updatedDepartment = { id: "department-1", name_en: "Engineering Ops" };
    mocks.returning.mockResolvedValue([updatedDepartment]);

    const result = await updateDepartment("department-1", { name_en: "Engineering Ops" });

    expect(mocks.update).toHaveBeenCalled();
    expect(mocks.set).toHaveBeenCalledWith(
      expect.objectContaining({ name_en: "Engineering Ops", updatedAt: expect.any(Date) }),
    );
    expect(result).toEqual(updatedDepartment);
  });

  it("returns null when updating a missing department", async () => {
    mocks.returning.mockResolvedValue([]);

    await expect(updateDepartment("missing-id", { name_en: "X" })).resolves.toBeNull();
  });

  it("deletes a department and returns its id", async () => {
    mocks.returning.mockResolvedValue([{ id: "department-1" }]);

    const result = await deleteDepartment("department-1");

    expect(mocks.delete).toHaveBeenCalled();
    expect(result).toEqual({ id: "department-1" });
  });

  it("returns null when deleting a missing department", async () => {
    mocks.returning.mockResolvedValue([]);

    await expect(deleteDepartment("missing-id")).resolves.toBeNull();
  });
});
