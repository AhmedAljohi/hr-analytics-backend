import { describe, expect, it } from "vitest";

import {
  createJobTitleSchema,
  jobTitleParamsSchema,
  updateJobTitleSchema,
} from "./job-title.schema.js";

describe("Job Title Schema", () => {
  it("accepts valid job title data", () => {
    const result = createJobTitleSchema.safeParse({
      name_ar: "مهندس برمجيات",
      name_en: "Software Engineer",
      description: "Builds and maintains software",
    });

    expect(result.success).toBe(true);
  });

  it("accepts job title data without a description", () => {
    const result = createJobTitleSchema.safeParse({
      name_ar: "محلل أعمال",
      name_en: "Business Analyst",
    });

    expect(result.success).toBe(true);
  });

  it("rejects missing bilingual names", () => {
    const result = createJobTitleSchema.safeParse({
      name_en: "Software Engineer",
    });

    expect(result.success).toBe(false);
  });

  it("rejects an empty job title name", () => {
    const result = createJobTitleSchema.safeParse({
      name_ar: "",
      name_en: "Software Engineer",
    });

    expect(result.success).toBe(false);
  });

  it("rejects an empty update payload", () => {
    const result = updateJobTitleSchema.safeParse({});

    expect(result.success).toBe(false);
  });

  it("validates job title id params", () => {
    expect(jobTitleParamsSchema.safeParse({ id: "not-a-uuid" }).success).toBe(false);
    expect(
      jobTitleParamsSchema.safeParse({ id: "3fa85f64-5717-4562-b3fc-2c963f66afa6" }).success,
    ).toBe(true);
  });
});
