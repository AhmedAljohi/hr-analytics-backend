import Fastify from "fastify";
import cors from "@fastify/cors";
import cookie from "@fastify/cookie";
import { ZodError } from "zod";
import { localizeErrorPayload } from "./common/i18n.js";
import { registerRoutes } from "./routes/index.js";

export function buildApp() {
  const app = Fastify({
    logger: true,
  });

  app.register(cookie);

  app.register(cors, {
    // `true` reflects the request origin, which is required when credentials are enabled.
    origin: true,
    credentials: true,
  });

  app.addHook("onSend", async (request, _reply, payload) => localizeErrorPayload(request, payload));

  app.setErrorHandler((error, _request, reply) => {
    if (error instanceof ZodError) {
      return reply.code(400).send({
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid request data",
          details: error.flatten(),
        },
      });
    }

    if ((error as { validation?: unknown }).validation) {
      return reply.code(400).send({
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid request data",
          details: (error as { validation?: unknown }).validation,
        },
      });
    }

    app.log.error(error);
    return reply.code(500).send({
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "Internal server error",
      },
    });
  });

  app.get("/health", async () => ({
    status: "ok",
    message: "HR Analytics API is running",
  }));

  app.register(registerRoutes, {
    prefix: "/api/v1",
  });

  return app;
}
