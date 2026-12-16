import { z } from "zod";

export const employmentStatuses = ["ACTIVE", "INACTIVE", "TERMINATED"] as const;

const uuidSchema = z.string().uuid();
const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Expected date in YYYY-MM-DD format")
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }, "Invalid calendar date");

export const createEmployeeSchema = z.object({
  userId: uuidSchema.nullable().optional(),
  employeeNumber: z.string().trim().min(1).max(50),
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  email: z.email().trim().toLowerCase().max(255),
  phone: z.string().trim().max(30).nullable().optional(),
  departmentId: uuidSchema,
  jobTitleId: uuidSchema,
  hireDate: dateSchema,
  employmentStatus: z.enum(employmentStatuses).default("ACTIVE"),
});

export const updateEmployeeSchema = createEmployeeSchema
  .omit({ userId: true })
  .partial()
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field must be provided",
  });

export const employeeIdParamsSchema = z.object({
  id: uuidSchema,
});

export const listEmployeesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().min(1).optional(),
  departmentId: uuidSchema.optional(),
  jobTitleId: uuidSchema.optional(),
  employmentStatus: z.enum(employmentStatuses).optional(),
});

export type CreateEmployeeInput = z.infer<typeof createEmployeeSchema>;
export type UpdateEmployeeInput = z.infer<typeof updateEmployeeSchema>;
export type ListEmployeesQuery = z.infer<typeof listEmployeesQuerySchema>;
