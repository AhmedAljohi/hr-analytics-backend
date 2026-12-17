import { z } from "zod";

export const createJobTitleSchema = z.object({
  name_ar: z.string().trim().min(1).max(255),
  name_en: z.string().trim().min(1).max(255),
  description: z.string().trim().max(1000).nullable().optional(),
});

export const updateJobTitleSchema = createJobTitleSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required",
  });

export const jobTitleParamsSchema = z.object({
  id: z.string().uuid(),
});

export type CreateJobTitleInput = z.infer<typeof createJobTitleSchema>;
export type UpdateJobTitleInput = z.infer<typeof updateJobTitleSchema>;
