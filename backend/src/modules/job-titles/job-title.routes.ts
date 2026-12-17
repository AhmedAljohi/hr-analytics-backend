import type { FastifyInstance, FastifyReply } from "fastify";
import { ZodError } from "zod";

import {
  createJobTitle,
  deleteJobTitle,
  getJobTitleById,
  getJobTitles,
  updateJobTitle,
} from "./job-title.service.js";
import {
  createJobTitleSchema,
  jobTitleParamsSchema,
  updateJobTitleSchema,
} from "./job-title.schema.js";
import { PERMISSIONS } from "../rbac/rbac.constants.js";
import { authenticate, requirePermission } from "../rbac/rbac.guard.js";

function sendError(
  reply: FastifyReply,
  statusCode: number,
  code: string,
  message: string,
  details?: unknown,
) {
  return reply.code(statusCode).send({
    error: { code, message, ...(details ? { details } : {}) },
  });
}

type DatabaseError = { code?: string; constraint?: string };

function getDatabaseError(error: unknown): DatabaseError | null {
  let current: unknown = error;
  const seen = new Set<unknown>();

  while (typeof current === "object" && current !== null && !seen.has(current)) {
    seen.add(current);

    const candidate = current as DatabaseError & { cause?: unknown };
    if (typeof candidate.code === "string") {
      return {
        code: candidate.code,
        constraint: typeof candidate.constraint === "string" ? candidate.constraint : undefined,
      };
    }

    current = candidate.cause;
  }

  return null;
}

function handleKnownError(reply: FastifyReply, error: unknown) {
  if (error instanceof ZodError) {
    return sendError(reply, 400, "VALIDATION_ERROR", "Invalid request data", error.flatten());
  }

  const databaseError = getDatabaseError(error);
  if (databaseError?.code === "23505") {
    return sendError(
      reply,
      409,
      "JOB_TITLE_ALREADY_EXISTS",
      "A job title with the same name already exists",
      databaseError.constraint,
    );
  }

  return null;
}

export async function jobTitleRoutes(app: FastifyInstance) {
  app.get(
    "/",
    {
      preHandler: [authenticate, requirePermission(PERMISSIONS.JOB_TITLES_READ)],
    },
    async (_request, reply) => {
      try {
        const jobTitles = await getJobTitles();
        return reply.send({ data: jobTitles });
      } catch (error) {
        const handled = handleKnownError(reply, error);
        if (handled) return handled;
        app.log.error(error);
        return sendError(reply, 500, "INTERNAL_SERVER_ERROR", "Unable to list job titles");
      }
    },
  );

  app.get(
    "/:id",
    {
      preHandler: [authenticate, requirePermission(PERMISSIONS.JOB_TITLES_READ)],
    },
    async (request, reply) => {
      try {
        const { id } = jobTitleParamsSchema.parse(request.params);
        const jobTitle = await getJobTitleById(id);

        if (!jobTitle) {
          return sendError(reply, 404, "JOB_TITLE_NOT_FOUND", "Job title not found");
        }

        return reply.send({ data: jobTitle });
      } catch (error) {
        const handled = handleKnownError(reply, error);
        if (handled) return handled;
        app.log.error(error);
        return sendError(reply, 500, "INTERNAL_SERVER_ERROR", "Unable to get job title");
      }
    },
  );

  app.post(
    "/",
    {
      preHandler: [authenticate, requirePermission(PERMISSIONS.JOB_TITLES_CREATE)],
    },
    async (request, reply) => {
      try {
        const data = createJobTitleSchema.parse(request.body);
        const jobTitle = await createJobTitle(data);
        return reply.code(201).send({ data: jobTitle });
      } catch (error) {
        const handled = handleKnownError(reply, error);
        if (handled) return handled;
        app.log.error(error);
        return sendError(reply, 500, "INTERNAL_SERVER_ERROR", "Unable to create job title");
      }
    },
  );

  app.patch(
    "/:id",
    {
      preHandler: [authenticate, requirePermission(PERMISSIONS.JOB_TITLES_UPDATE)],
    },
    async (request, reply) => {
      try {
        const { id } = jobTitleParamsSchema.parse(request.params);
        const data = updateJobTitleSchema.parse(request.body);

        const jobTitle = await updateJobTitle(id, data);
        if (!jobTitle) {
          return sendError(reply, 404, "JOB_TITLE_NOT_FOUND", "Job title not found");
        }

        return reply.send({ data: jobTitle });
      } catch (error) {
        const handled = handleKnownError(reply, error);
        if (handled) return handled;
        app.log.error(error);
        return sendError(reply, 500, "INTERNAL_SERVER_ERROR", "Unable to update job title");
      }
    },
  );

  app.delete(
    "/:id",
    {
      preHandler: [authenticate, requirePermission(PERMISSIONS.JOB_TITLES_DELETE)],
    },
    async (request, reply) => {
      try {
        const { id } = jobTitleParamsSchema.parse(request.params);
        const jobTitle = await deleteJobTitle(id);

        if (!jobTitle) {
          return sendError(reply, 404, "JOB_TITLE_NOT_FOUND", "Job title not found");
        }

        return reply.send({
          data: jobTitle,
          message: "Job title deleted successfully",
        });
      } catch (error) {
        const handled = handleKnownError(reply, error);
        if (handled) return handled;
        app.log.error(error);
        return sendError(reply, 500, "INTERNAL_SERVER_ERROR", "Unable to delete job title");
      }
    },
  );
}
