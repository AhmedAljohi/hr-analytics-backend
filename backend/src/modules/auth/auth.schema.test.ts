import { describe, expect, it } from "vitest";

import { loginSchema } from "./auth.schema.js";

describe("loginSchema", () => {
  it("trims and lowercases the email before validating it", () => {
    expect(
      loginSchema.safeParse({ email: "  Admin@Example.COM  ", password: "Secret123!" }),
    ).toEqual({
      success: true,
      data: { email: "admin@example.com", password: "Secret123!" },
    });
  });

  it("rejects a malformed email even after trimming", () => {
    expect(
      loginSchema.safeParse({ email: "  not-an-email  ", password: "Secret123!" }).success,
    ).toBe(false);
  });

  it("accepts a password of exactly 72 bytes", () => {
    expect(
      loginSchema.safeParse({ email: "admin@example.com", password: "A".repeat(72) }).success,
    ).toBe(true);
  });

  it("rejects a password of 73 ASCII bytes", () => {
    expect(
      loginSchema.safeParse({ email: "admin@example.com", password: "A".repeat(73) }).success,
    ).toBe(false);
  });

  it("rejects multibyte passwords over 72 bytes", () => {
    // Arabic characters are 2 bytes each in UTF-8.
    expect(
      loginSchema.safeParse({ email: "admin@example.com", password: "ا".repeat(37) }).success,
    ).toBe(false);
  });
});
