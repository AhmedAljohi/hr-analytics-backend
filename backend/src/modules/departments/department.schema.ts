import { z } from "zod";

export const createDepartmentSchema = z.object({
  name_ar: z.string().trim().min(1).max(255),
  name_en: z.string().trim().min(1).max(255),
  description: z.string().trim().max(1000).nullable().optional(),
});

export const updateDepartmentSchema = createDepartmentSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required",
  });

export const departmentParamsSchema = z.object({
  id: z.string().uuid(),
});

export type CreateDepartmentInput = z.infer<typeof createDepartmentSchema>;
export type UpdateDepartmentInput = z.infer<typeof updateDepartmentSchema>;