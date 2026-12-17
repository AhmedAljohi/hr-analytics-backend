import Fastify, { type FastifyInstance } from "fastify";
import { DrizzleQueryError } from "drizzle-orm/errors";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const serviceMocks = vi.hoisted(() => ({
  getJobTitles: vi.fn(),
  getJobTitleById: vi.fn(),
  createJobTitle: vi.fn(),
  updateJobTitle: vi.fn(),
  deleteJobTitle: vi.fn(),
}));

vi.mock("./job-title.service.js", () => serviceMocks);

// Route guards pull in the DB layer; isolate them so this test needs no DATABASE_URL.
vi.mock("../rbac/rbac.guard.js", () => ({
  authenticate: async () => {},
  requirePermission: () => async () => {},
}));

import { jobTitleRoutes } from "./job-title.routes.js";

const jobTitleId = "3fa85f64-5717-4562-b3fc-2c963f66afa6";

function makeWrappedUniqueError(constraint = "job_titles_name_en_unique") {
  const pgError = Object.assign(new Error("duplicate key value violates unique constraint"), {
    code: "23505",
    constraint,
  });

  return new DrizzleQueryError("insert into job_titles ...", [], pgError);
}

describe("Job Title Routes", () => {
  let app: FastifyInstance;

  beforeEach(async () => {
    vi.clearAllMocks();
    app = Fastify();
    await app.register(jobTitleRoutes, { prefix: "/job-titles" });
  });

  afterEach(async () => {
    await app.close();
  });

  it("maps a wrapped unique constraint error on POST to 409", async () => {
    serviceMocks.createJobTitle.mockRejectedValue(
      makeWrappedUniqueError("job_titles_name_en_unique"),
    );

    const response = await app.inject({
      method: "POST",
      url: "/job-titles/",
      payload: {
        name_ar: "مهندس برمجيات",
        name_en: "Software Engineer",
      },
    });

    expect(response.statusCode).toBe(409);
    expect(response.json()).toEqual({
      error: {
        code: "JOB_TITLE_ALREADY_EXISTS",
        message: "A job title with the same name already exists",
        details: "job_titles_name_en_unique",
      },
    });
  });

  it("maps a wrapped unique constraint error on PATCH to 409", async () => {
    serviceMocks.updateJobTitle.mockRejectedValue(
      makeWrappedUniqueError("job_titles_name_ar_unique"),
    );

    const response = await app.inject({
      method: "PATCH",
      url: `/job-titles/${jobTitleId}`,
      payload: {
        name_ar: "مهندس برمجيات",
      },
    });

    expect(response.statusCode).toBe(409);
    expect(response.json()).toEqual({
      error: {
        code: "JOB_TITLE_ALREADY_EXISTS",
        message: "A job title with the same name already exists",
        details: "job_titles_name_ar_unique",
      },
    });
  });

  it("still maps an unwrapped PostgreSQL unique constraint error to 409", async () => {
    const pgError = Object.assign(new Error("duplicate key value violates unique constraint"), {
      code: "23505",
      constraint: "job_titles_name_en_unique",
    });
    serviceMocks.createJobTitle.mockRejectedValue(pgError);

    const response = await app.inject({
      method: "POST",
      url: "/job-titles/",
      payload: {
        name_ar: "محلل أعمال",
        name_en: "Business Analyst",
      },
    });

    expect(response.statusCode).toBe(409);
    expect(response.json().error.code).toBe("JOB_TITLE_ALREADY_EXISTS");
  });

  it("keeps the generic 500 response for unknown errors", async () => {
    const wrappedError = new DrizzleQueryError(
      "insert into job_titles ...",
      [],
      Object.assign(new Error("connection lost"), { code: "08006" }),
    );
    serviceMocks.createJobTitle.mockRejectedValue(wrappedError);

    const response = await app.inject({
      method: "POST",
      url: "/job-titles/",
      payload: {
        name_ar: "محلل أعمال",
        name_en: "Business Analyst",
      },
    });

    expect(response.statusCode).toBe(500);
    expect(response.json()).toEqual({
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "Unable to create job title",
      },
    });
  });
});
