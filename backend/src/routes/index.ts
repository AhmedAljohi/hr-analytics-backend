import type { FastifyInstance } from "fastify";

import { authRoutes } from "../modules/auth/auth.routes.js";
import { departmentRoutes } from "../modules/departments/department.routes.js";
import { employeeRoutes } from "../modules/employees/employee.routes.js";
import { jobTitleRoutes } from "../modules/job-titles/job-title.routes.js";

export async function registerRoutes(app: FastifyInstance) {
  app.register(authRoutes, {
    prefix: "/auth",
  });

  app.register(departmentRoutes, {
    prefix: "/departments",
  });

  app.register(jobTitleRoutes, {
    prefix: "/job-titles",
  });

  // employeeRoutes declares its full paths (including /employees) internally.
  app.register(employeeRoutes);
}
