import type { FastifyPluginAsync, FastifyReply } from "fastify";

import {
  createEmployeeSchema,
  employeeIdParamsSchema,
  listEmployeesQuerySchema,
  updateEmployeeSchema,
} from "./employee.schema.js";
import {
  employeeService,
  type EmployeeService,
} from "./employee.service.js";

type EmployeeRoutesOptions = {
  service?: EmployeeService;
};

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

function sendDatabaseError(reply: FastifyReply, error: unknown) {
  const databaseError = error as { code?: string; constraint?: string };

  if (databaseError?.code === "23505") {
    return sendError(
      reply,
      409,
      "EMPLOYEE_ALREADY_EXISTS",
      "Employee number, email, or user link is already in use",
      databaseError.constraint,
    );
  }

  if (databaseError?.code === "23503") {
    return sendError(
      reply,
      400,
      "INVALID_REFERENCE",
      "The selected user, department, or job title does not exist",
      databaseError.constraint,
    );
  }

  return null;
}

export const employeeRoutes: FastifyPluginAsync<EmployeeRoutesOptions> = async (
  fastify,
  options,
) => {
  const service = options.service ?? employeeService;

  fastify.get("/employees", async (request, reply) => {
    const parsed = listEmployeesQuerySchema.safeParse(request.query);
    if (!parsed.success) {
      return sendError(reply, 400, "VALIDATION_ERROR", "Invalid query parameters", parsed.error.flatten());
    }

    try {
      const result = await service.list(parsed.data);
      return reply.code(200).send(result);
    } catch (error) {
      request.log.error(error);
      return sendError(reply, 500, "INTERNAL_SERVER_ERROR", "Unable to list employees");
    }
  });

  fastify.get<{ Params: { id: string } }>("/employees/:id", async (request, reply) => {
    const parsed = employeeIdParamsSchema.safeParse(request.params);
    if (!parsed.success) {
      return sendError(reply, 400, "VALIDATION_ERROR", "Invalid employee ID", parsed.error.flatten());
    }

    try {
      const employee = await service.getById(parsed.data.id);
      if (!employee) return sendError(reply, 404, "EMPLOYEE_NOT_FOUND", "Employee not found");
      return reply.code(200).send({ data: employee });
    } catch (error) {
      request.log.error(error);
      return sendError(reply, 500, "INTERNAL_SERVER_ERROR", "Unable to get employee");
    }
  });

  fastify.post("/employees", async (request, reply) => {
    const parsed = createEmployeeSchema.safeParse(request.body);
    if (!parsed.success) {
      return sendError(reply, 400, "VALIDATION_ERROR", "Invalid employee data", parsed.error.flatten());
    }

    try {
      const employee = await service.create(parsed.data);
      return reply.code(201).send({ data: employee });
    } catch (error) {
      const handled = sendDatabaseError(reply, error);
      if (handled) return handled;
      request.log.error(error);
      return sendError(reply, 500, "INTERNAL_SERVER_ERROR", "Unable to create employee");
    }
  });

  fastify.patch<{ Params: { id: string } }>("/employees/:id", async (request, reply) => {
    const params = employeeIdParamsSchema.safeParse(request.params);
    if (!params.success) {
      return sendError(reply, 400, "VALIDATION_ERROR", "Invalid employee ID", params.error.flatten());
    }

    const body = updateEmployeeSchema.safeParse(request.body);
    if (!body.success) {
      return sendError(reply, 400, "VALIDATION_ERROR", "Invalid employee data", body.error.flatten());
    }

    try {
      const employee = await service.update(params.data.id, body.data);
      if (!employee) return sendError(reply, 404, "EMPLOYEE_NOT_FOUND", "Employee not found");
      return reply.code(200).send({ data: employee });
    } catch (error) {
      const handled = sendDatabaseError(reply, error);
      if (handled) return handled;
      request.log.error(error);
      return sendError(reply, 500, "INTERNAL_SERVER_ERROR", "Unable to update employee");
    }
  });

  fastify.delete<{ Params: { id: string } }>("/employees/:id", async (request, reply) => {
    const parsed = employeeIdParamsSchema.safeParse(request.params);
    if (!parsed.success) {
      return sendError(reply, 400, "VALIDATION_ERROR", "Invalid employee ID", parsed.error.flatten());
    }

    try {
      const deleted = await service.remove(parsed.data.id);
      if (!deleted) return sendError(reply, 404, "EMPLOYEE_NOT_FOUND", "Employee not found");
      return reply.code(200).send({ data: deleted, message: "Employee deleted successfully" });
    } catch (error) {
      const handled = sendDatabaseError(reply, error);
      if (handled) return handled;
      request.log.error(error);
      return sendError(reply, 500, "INTERNAL_SERVER_ERROR", "Unable to delete employee");
    }
  });
};
