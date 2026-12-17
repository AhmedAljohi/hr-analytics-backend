import Fastify, { type FastifyInstance } from "fastify";
import { DrizzleQueryError } from "drizzle-orm/errors";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  authUser: undefined as unknown,
  list: vi.fn(),
  getById: vi.fn(),
  getByUserId: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
}));

vi.mock("../rbac/rbac.guard.js", () => ({
  authenticate: async (request: { authUser: unknown }) => {
    request.authUser = mocks.authUser;
  },
  requirePermission: () => async () => {},
}));

// The route module imports the default service at load time; tests inject a fake via options.
vi.mock("./employee.service.js", () => ({
  employeeService: {},
}));

import { employeeRoutes } from "./employee.routes.js";
import type { EmployeeService } from "./employee.service.js";

const employeeId = "3fa85f64-5717-4562-b3fc-2c963f66afa6";
const departmentId = "8fa85f64-5717-4562-b3fc-2c963f66afa6";
const jobTitleId = "9fa85f64-5717-4562-b3fc-2c963f66afa6";

function wrappedError(code: string, constraint: string) {
  return new DrizzleQueryError(
    "insert into employees ...",
    [],
    Object.assign(new Error("database error"), { code, constraint }),
  );
}

const validEmployee = {
  employeeNumber: "EMP-1001",
  firstName: "Ahmad",
  lastName: "Ali",
  email: "ahmad@example.com",
  departmentId,
  jobTitleId,
  hireDate: "2026-01-15",
};

describe("Employee Routes", () => {
  let app: FastifyInstance;

  beforeEach(async () => {
    vi.clearAllMocks();
    mocks.authUser = {
      id: "user-1",
      email: "admin@example.com",
      roles: ["ADMIN"],
      permissions: [
        "employees:read",
        "employees:create",
        "employees:update",
        "employees:delete",
        "employees:read_self",
      ],
    };
    const service = {
      list: mocks.list,
      getById: mocks.getById,
      getByUserId: mocks.getByUserId,
      create: mocks.create,
      update: mocks.update,
      remove: mocks.remove,
    } as unknown as EmployeeService;
    app = Fastify();
    await app.register(employeeRoutes, { service });
  });

  afterEach(async () => {
    await app.close();
  });

  it("maps a wrapped unique violation to 409", async () => {
    mocks.create.mockRejectedValue(wrappedError("23505", "employees_email_unique"));

    const response = await app.inject({
      method: "POST",
      url: "/employees",
      payload: validEmployee,
    });

    expect(response.statusCode).toBe(409);
    expect(response.json().error).toMatchObject({
      code: "EMPLOYEE_ALREADY_EXISTS",
      details: "employees_email_unique",
    });
  });

  it("maps a wrapped foreign key violation to 400", async () => {
    mocks.create.mockRejectedValue(wrappedError("23503", "employees_department_id_fk"));

    const response = await app.inject({
      method: "POST",
      url: "/employees",
      payload: validEmployee,
    });

    expect(response.statusCode).toBe(400);
    expect(response.json().error.code).toBe("INVALID_REFERENCE");
  });

  it("returns the current user's employee record from /employees/me", async () => {
    const record = { id: employeeId, ...validEmployee, userId: "user-1" };
    mocks.getByUserId.mockResolvedValue(record);

    const response = await app.inject("/employees/me");

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ data: record });
    expect(mocks.getByUserId).toHaveBeenCalledWith("user-1");
  });

  it("returns 404 when the current user has no employee record", async () => {
    mocks.getByUserId.mockResolvedValue(null);

    const response = await app.inject("/employees/me");

    expect(response.statusCode).toBe(404);
    expect(response.json().error.code).toBe("EMPLOYEE_NOT_FOUND");
  });

  it("rejects an invalid employee id with 400", async () => {
    const response = await app.inject("/employees/not-a-uuid");

    expect(response.statusCode).toBe(400);
    expect(response.json().error.code).toBe("VALIDATION_ERROR");
  });

  it("returns paginated data from the service", async () => {
    mocks.list.mockResolvedValue({
      data: [],
      meta: { page: 1, limit: 20, total: 0, totalPages: 0 },
    });

    const response = await app.inject("/employees?page=1&limit=20");

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      data: [],
      meta: { page: 1, limit: 20, total: 0, totalPages: 0 },
    });
  });
});
