import { describe, it, expect } from "vitest";

import { createDepartmentSchema } from "./department.schema";

describe("Department Schema", () => {
  it("should accept valid department data", () => {
    const result = createDepartmentSchema.safeParse({
      name: "Engineering",
      description: "Software Engineering Department",
    });

    expect(result.success).toBe(true);
  });

  it("should reject an empty department name", () => {
    const result = createDepartmentSchema.safeParse({
      name: "",
      description: "Software Engineering Department",
    });

    expect(result.success).toBe(false);
  });
});