import { z } from "zod";

import { isPasswordTooLong, PASSWORD_LENGTH_MESSAGE } from "./password.js";

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z
    .string()
    .min(1)
    .max(200)
    .refine((value) => !isPasswordTooLong(value), PASSWORD_LENGTH_MESSAGE),
});

export type LoginInput = z.infer<typeof loginSchema>;
