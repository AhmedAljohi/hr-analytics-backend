
import type { FastifyInstance } from "fastify";

import { departmentRoutes } from "../modules/departments/department.routes.js";

export async function registerRoutes(app: FastifyInstance) {
  app.register(departmentRoutes, {
    prefix: "/departments",
  });
}
