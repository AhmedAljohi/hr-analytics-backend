
import Fastify from "fastify";
import { registerRoutes } from "./routes/index.js";

export function buildApp() {
  const app = Fastify({
    logger: true,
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
