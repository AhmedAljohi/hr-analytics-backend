import { describe, expect, it } from "vitest";

import {
  createDepartmentSchema,
  departmentParamsSchema,
  updateDepartmentSchema,
} from "./department.schema.js";

describe("Department Schema", () => {
  it("accepts valid department data", () => {
    const result = createDepartmentSchema.safeParse({
      name_ar: "الهندسة",
      name_en: "Engineering",
      description: "Software Engineering Department",
    });

    expect(result.success).toBe(true);
  });

  it("rejects missing bilingual names", () => {
    const result = createDepartmentSchema.safeParse({
      name_en: "Engineering",
    });

    expect(result.success).toBe(false);
  });

  it("rejects an empty department name", () => {
    const result = createDepartmentSchema.safeParse({
      name_ar: "",
      name_en: "Engineering",
    });

    expect(result.success).toBe(false);
  });

  it("rejects an empty update payload", () => {
    const result = updateDepartmentSchema.safeParse({});

    expect(result.success).toBe(false);
  });

  it("validates department id params", () => {
    expect(departmentParamsSchema.safeParse({ id: "not-a-uuid" }).success).toBe(false);
    expect(
      departmentParamsSchema.safeParse({ id: "3fa85f64-5717-4562-b3fc-2c963f66afa6" }).success,
    ).toBe(true);
  });
});