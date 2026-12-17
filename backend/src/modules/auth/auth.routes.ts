import type { FastifyInstance, FastifyReply } from "fastify";
import { ZodError } from "zod";

import { authenticate } from "../rbac/rbac.guard.js";
import { loginSchema } from "./auth.schema.js";
import { loginUser } from "./auth.service.js";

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

export async function authRoutes(app: FastifyInstance) {
  app.post("/login", async (request, reply) => {
    try {
      const input = loginSchema.parse(request.body);
      const result = await loginUser(input);

      if (result.status === "invalid") {
        return sendError(reply, 401, "INVALID_CREDENTIALS", "Invalid email or password");
      }

      if (result.status === "inactive") {
        return sendError(reply, 403, "ACCOUNT_INACTIVE", "Account is inactive");
      }

      return reply.send({ data: result.data });
    } catch (error) {
      if (error instanceof ZodError) {
        return sendError(reply, 400, "VALIDATION_ERROR", "Invalid login data", error.flatten());
      }

      app.log.error(error);
      return sendError(reply, 500, "INTERNAL_SERVER_ERROR", "Unable to log in");
    }
  });

  app.get("/me", { preHandler: [authenticate] }, async (request, reply) => {
    return reply.send({ data: request.authUser });
  });
}
