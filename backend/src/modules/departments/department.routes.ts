
import type { FastifyInstance } from "fastify";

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

export async function departmentRoutes(app: FastifyInstance) {
  // GET /departments
  app.get("/departments", async (_request, reply) => {
    const departments = await getDepartments();

    return reply.send(departments);
  });

  // GET /departments/:id
  app.get("/departments/:id", async (request, reply) => {
    const { id } = departmentParamsSchema.parse(request.params);

    const department = await getDepartmentById(id);

    if (!department) {
      return reply.code(404).send({
        message: "Department not found",
      });
    }

    return reply.send(department);
  });

  // POST /departments
  app.post("/departments", async (request, reply) => {
    const data = createDepartmentSchema.parse(request.body);

    const department = await createDepartment(data);

    return reply.code(201).send(department);
  });

  // PATCH /departments/:id
  app.patch("/departments/:id", async (request, reply) => {
    const { id } = departmentParamsSchema.parse(request.params);
    const data = updateDepartmentSchema.parse(request.body);

    const department = await updateDepartment(id, data);

    if (!department) {
      return reply.code(404).send({
        message: "Department not found",
      });
    }

    return reply.send(department);
  });

  // DELETE /departments/:id
  app.delete("/departments/:id", async (request, reply) => {
    const { id } = departmentParamsSchema.parse(request.params);

    const department = await deleteDepartment(id);

    if (!department) {
      return reply.code(404).send({
        message: "Department not found",
      });
    }

    return reply.code(204).send();
  });
}
