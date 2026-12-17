
import type { FastifyInstance } from "fastify";

import { departmentRoutes } from "../modules/departments/department.routes.js";
import { jobTitleRoutes } from "../modules/job-titles/job-title.routes.js";

export async function registerRoutes(app: FastifyInstance) {
  app.register(departmentRoutes, {
    prefix: "/departments",
  });

  app.register(jobTitleRoutes, {
    prefix: "/job-titles",
  });
}
