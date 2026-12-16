
import type { FastifyInstance, FastifyReply } from "fastify";
import { ZodError } from "zod";

import {
  createDepartment,
  deleteDepartment,
  getDepartmentById,
  getDepartments,
  updateDepartment,
} from "./department.service.js";

import {
  createDepartmentSchema,
  departmentParamsSchema,
  updateDepartmentSchema,
} from "./department.schema.js";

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

function handleKnownError(reply: FastifyReply, error: unknown) {
  if (error instanceof ZodError) {
    return sendError(reply, 400, "VALIDATION_ERROR", "Invalid request data", error.flatten());
  }

  const databaseError = error as { code?: string; constraint?: string };
  if (databaseError?.code === "23505") {
    return sendError(
      reply,
      409,
      "DEPARTMENT_ALREADY_EXISTS",
      "A department with the same name already exists",
      databaseError.constraint,
    );
  }

  return null;
}

export async function departmentRoutes(app: FastifyInstance) {
  app.get("/", async (_request, reply) => {
    try {
      const departments = await getDepartments();
      return reply.send({ data: departments });
    } catch (error) {
      const handled = handleKnownError(reply, error);
      if (handled) return handled;
      app.log.error(error);
      return sendError(reply, 500, "INTERNAL_SERVER_ERROR", "Unable to list departments");
    }
  });

  app.get("/:id", async (request, reply) => {
    try {
      const { id } = departmentParamsSchema.parse(request.params);
      const department = await getDepartmentById(id);

      if (!department) {
        return sendError(reply, 404, "DEPARTMENT_NOT_FOUND", "Department not found");
      }

      return reply.send({ data: department });
    } catch (error) {
      const handled = handleKnownError(reply, error);
      if (handled) return handled;
      app.log.error(error);
      return sendError(reply, 500, "INTERNAL_SERVER_ERROR", "Unable to get department");
    }
  });

  app.post("/", async (request, reply) => {
    try {
      const data = createDepartmentSchema.parse(request.body);
      const department = await createDepartment(data);
      return reply.code(201).send({ data: department });
    } catch (error) {
      const handled = handleKnownError(reply, error);
      if (handled) return handled;
      app.log.error(error);
      return sendError(reply, 500, "INTERNAL_SERVER_ERROR", "Unable to create department");
    }
  });

  app.patch("/:id", async (request, reply) => {
    try {
      const { id } = departmentParamsSchema.parse(request.params);
      const data = updateDepartmentSchema.parse(request.body);

      const department = await updateDepartment(id, data);
      if (!department) {
        return sendError(reply, 404, "DEPARTMENT_NOT_FOUND", "Department not found");
      }

      return reply.send({ data: department });
    } catch (error) {
      const handled = handleKnownError(reply, error);
      if (handled) return handled;
      app.log.error(error);
      return sendError(reply, 500, "INTERNAL_SERVER_ERROR", "Unable to update department");
    }
  });

  app.delete("/:id", async (request, reply) => {
    try {
      const { id } = departmentParamsSchema.parse(request.params);
      const department = await deleteDepartment(id);

      if (!department) {
        return sendError(reply, 404, "DEPARTMENT_NOT_FOUND", "Department not found");
      }

      return reply.send({
        data: department,
        message: "Department deleted successfully",
      });
    } catch (error) {
      const handled = handleKnownError(reply, error);
      if (handled) return handled;
      app.log.error(error);
      return sendError(reply, 500, "INTERNAL_SERVER_ERROR", "Unable to delete department");
    }
  });
}
