import Fastify, { type FastifyInstance } from "fastify";
import { DrizzleQueryError } from "drizzle-orm/errors";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const serviceMocks = vi.hoisted(() => ({
  getDepartments: vi.fn(),
  getDepartmentById: vi.fn(),
  createDepartment: vi.fn(),
  updateDepartment: vi.fn(),
  deleteDepartment: vi.fn(),
}));

vi.mock("./department.service.js", () => serviceMocks);

vi.mock("../rbac/rbac.guard.js", () => ({
  authenticate: async () => {},
  requirePermission: () => async () => {},
}));

import { departmentRoutes } from "./department.routes.js";

const departmentId = "3fa85f64-5717-4562-b3fc-2c963f66afa6";

function makeWrappedUniqueError(constraint = "departments_name_en_unique") {
  const pgError = Object.assign(new Error("duplicate key value violates unique constraint"), {
    code: "23505",
    constraint,
  });

  return new DrizzleQueryError("insert into departments ...", [], pgError);
}

describe("Department Routes", () => {
  let app: FastifyInstance;

  beforeEach(async () => {
    vi.clearAllMocks();
    app = Fastify();
    await app.register(departmentRoutes, { prefix: "/departments" });
  });

  afterEach(async () => {
    await app.close();
  });

  it("maps a wrapped unique constraint error on POST to 409", async () => {
    serviceMocks.createDepartment.mockRejectedValue(makeWrappedUniqueError());

    const response = await app.inject({
      method: "POST",
      url: "/departments/",
      payload: { name_ar: "الموارد البشرية", name_en: "Human Resources" },
    });

    expect(response.statusCode).toBe(409);
    expect(response.json().error).toEqual({
      code: "DEPARTMENT_ALREADY_EXISTS",
      message: "A department with the same name already exists",
      details: "departments_name_en_unique",
    });
  });

  it("still maps a wrapped unique constraint error on PATCH to 409", async () => {
    serviceMocks.updateDepartment.mockRejectedValue(
      makeWrappedUniqueError("departments_name_ar_unique"),
    );

    const response = await app.inject({
      method: "PATCH",
      url: `/departments/${departmentId}`,
      payload: { name_ar: "المالية" },
    });

    expect(response.statusCode).toBe(409);
    expect(response.json().error.code).toBe("DEPARTMENT_ALREADY_EXISTS");
  });

  it("returns 201 with the created department on POST", async () => {
    const department = {
      id: departmentId,
      name_ar: "الموارد البشرية",
      name_en: "Human Resources",
    };
    serviceMocks.createDepartment.mockResolvedValue(department);

    const response = await app.inject({
      method: "POST",
      url: "/departments/",
      payload: { name_ar: department.name_ar, name_en: department.name_en },
    });

    expect(response.statusCode).toBe(201);
    expect(response.json()).toEqual({ data: department });
  });

  it("returns 200 with the updated department on PATCH", async () => {
    const department = { id: departmentId, name_ar: "المالية", name_en: "Finance" };
    serviceMocks.updateDepartment.mockResolvedValue(department);

    const response = await app.inject({
      method: "PATCH",
      url: `/departments/${departmentId}`,
      payload: { name_en: "Finance" },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ data: department });
  });

  it("keeps the generic 500 response for unknown errors", async () => {
    serviceMocks.createDepartment.mockRejectedValue(new Error("boom"));

    const response = await app.inject({
      method: "POST",
      url: "/departments/",
      payload: { name_ar: "الموارد البشرية", name_en: "Human Resources" },
    });

    expect(response.statusCode).toBe(500);
    expect(response.json().error.code).toBe("INTERNAL_SERVER_ERROR");
  });
});
