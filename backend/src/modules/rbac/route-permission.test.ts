import Fastify, { type FastifyInstance } from "fastify";
import cookie from "@fastify/cookie";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  verifyAccessToken: vi.fn(),
  getUserAccess: vi.fn(),
  department: {
    getDepartments: vi.fn(),
    getDepartmentById: vi.fn(),
    createDepartment: vi.fn(),
    updateDepartment: vi.fn(),
    deleteDepartment: vi.fn(),
  },
  jobTitle: {
    getJobTitles: vi.fn(),
    getJobTitleById: vi.fn(),
    createJobTitle: vi.fn(),
    updateJobTitle: vi.fn(),
    deleteJobTitle: vi.fn(),
  },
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

vi.mock("../departments/department.service.js", () => mocks.department);
vi.mock("../job-titles/job-title.service.js", () => mocks.jobTitle);

import { departmentRoutes } from "../departments/department.routes.js";
import { jobTitleRoutes } from "../job-titles/job-title.routes.js";
import { PERMISSIONS } from "./rbac.constants.js";

const id = "3fa85f64-5717-4562-b3fc-2c963f66afa6";
const authHeader = { cookie: "hr_access_token=valid-token" };

type RouteCase = {
  label: string;
  method: "GET" | "POST" | "PATCH" | "DELETE";
  url: string;
  payload?: Record<string, string>;
  permission: string;
  service: ReturnType<typeof vi.fn>;
  value: unknown;
};

const cases: RouteCase[] = [
  {
    label: "departments list",
    method: "GET",
    url: "/departments/",
    permission: PERMISSIONS.DEPARTMENTS_READ,
    service: mocks.department.getDepartments,
    value: [],
  },
  {
    label: "departments get",
    method: "GET",
    url: `/departments/${id}`,
    permission: PERMISSIONS.DEPARTMENTS_READ,
    service: mocks.department.getDepartmentById,
    value: { id },
  },
  {
    label: "departments create",
    method: "POST",
    url: "/departments/",
    payload: { name_ar: "المالية", name_en: "Finance" },
    permission: PERMISSIONS.DEPARTMENTS_CREATE,
    service: mocks.department.createDepartment,
    value: { id },
  },
  {
    label: "departments update",
    method: "PATCH",
    url: `/departments/${id}`,
    payload: { name_ar: "المالية" },
    permission: PERMISSIONS.DEPARTMENTS_UPDATE,
    service: mocks.department.updateDepartment,
    value: { id },
  },
  {
    label: "departments delete",
    method: "DELETE",
    url: `/departments/${id}`,
    permission: PERMISSIONS.DEPARTMENTS_DELETE,
    service: mocks.department.deleteDepartment,
    value: { id },
  },
  {
    label: "job titles list",
    method: "GET",
    url: "/job-titles/",
    permission: PERMISSIONS.JOB_TITLES_READ,
    service: mocks.jobTitle.getJobTitles,
    value: [],
  },
  {
    label: "job titles get",
    method: "GET",
    url: `/job-titles/${id}`,
    permission: PERMISSIONS.JOB_TITLES_READ,
    service: mocks.jobTitle.getJobTitleById,
    value: { id },
  },
  {
    label: "job titles create",
    method: "POST",
    url: "/job-titles/",
    payload: { name_ar: "مهندس", name_en: "Engineer" },
    permission: PERMISSIONS.JOB_TITLES_CREATE,
    service: mocks.jobTitle.createJobTitle,
    value: { id },
  },
  {
    label: "job titles update",
    method: "PATCH",
    url: `/job-titles/${id}`,
    payload: { name_ar: "مهندس" },
    permission: PERMISSIONS.JOB_TITLES_UPDATE,
    service: mocks.jobTitle.updateJobTitle,
    value: { id },
  },
  {
    label: "job titles delete",
    method: "DELETE",
    url: `/job-titles/${id}`,
    permission: PERMISSIONS.JOB_TITLES_DELETE,
    service: mocks.jobTitle.deleteJobTitle,
    value: { id },
  },
];

describe("CRUD route permission enforcement", () => {
  let app: FastifyInstance;

  beforeEach(async () => {
    vi.clearAllMocks();
    mocks.verifyAccessToken.mockResolvedValue("user-1");
    mocks.getUserAccess.mockResolvedValue({
      id: "user-1",
      email: "admin@example.com",
      roles: ["ADMIN"],
      permissions: cases.map((routeCase) => routeCase.permission),
    });

    app = Fastify();
    await app.register(cookie);
    await app.register(departmentRoutes, { prefix: "/departments" });
    await app.register(jobTitleRoutes, { prefix: "/job-titles" });
  });

  afterEach(async () => {
    await app.close();
  });

  for (const routeCase of cases) {
    it(`${routeCase.label}: returns 401 without authentication`, async () => {
      const response = await app.inject({
        method: routeCase.method,
        url: routeCase.url,
        payload: routeCase.payload,
      });

      expect(response.statusCode).toBe(401);
      expect(routeCase.service).not.toHaveBeenCalled();
    });

    it(`${routeCase.label}: returns 403 without the required permission`, async () => {
      mocks.getUserAccess.mockResolvedValue({
        id: "user-2",
        email: "employee@example.com",
        roles: ["EMPLOYEE"],
        permissions: [],
      });

      const response = await app.inject({
        method: routeCase.method,
        url: routeCase.url,
        payload: routeCase.payload,
        headers: authHeader,
      });

      expect(response.statusCode).toBe(403);
      expect(routeCase.service).not.toHaveBeenCalled();
    });

    it(`${routeCase.label}: executes the service with the required permission`, async () => {
      routeCase.service.mockResolvedValue(routeCase.value);

      const response = await app.inject({
        method: routeCase.method,
        url: routeCase.url,
        payload: routeCase.payload,
        headers: authHeader,
      });

      expect([200, 201]).toContain(response.statusCode);
      expect(routeCase.service).toHaveBeenCalled();
    });
  }
});
