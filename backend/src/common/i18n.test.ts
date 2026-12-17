import Fastify from "fastify";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";

import { localizeErrorPayload, resolveLocale } from "./i18n.js";

describe("i18n locale resolution", () => {
  it("defaults to English without an Accept-Language header", () => {
    expect(resolveLocale()).toBe("en");
  });

  it("accepts ar and regional Arabic variants", () => {
    expect(resolveLocale("ar")).toBe("ar");
    expect(resolveLocale("ar-SA,ar;q=0.9")).toBe("ar");
    expect(resolveLocale("AR")).toBe("ar");
  });

  it("falls back to English for other languages", () => {
    expect(resolveLocale("en-US,en;q=0.9")).toBe("en");
    expect(resolveLocale("fr")).toBe("en");
  });
});

describe("onSend error localization", () => {
  let app: FastifyInstance;

  beforeEach(async () => {
    app = Fastify();
    app.addHook("onSend", async (request, _reply, payload) =>
      localizeErrorPayload(request, payload),
    );
    app.get("/not-found", async (_request, reply) =>
      reply.code(404).send({
        error: { code: "DEPARTMENT_NOT_FOUND", message: "Department not found" },
      }),
    );
    app.get("/plain", async () => ({ status: "ok" }));
  });

  afterEach(async () => {
    await app.close();
  });

  it("keeps English responses unchanged", async () => {
    const response = await app.inject({
      url: "/not-found",
      headers: { "accept-language": "en" },
    });

    expect(response.json().error.message).toBe("Department not found");
  });

  it("localizes known error codes to Arabic when requested", async () => {
    const response = await app.inject({
      url: "/not-found",
      headers: { "accept-language": "ar" },
    });

    expect(response.json().error).toMatchObject({
      code: "DEPARTMENT_NOT_FOUND",
      message: "القسم غير موجود",
    });
  });

  it("preserves stable error codes and details", async () => {
    app.get("/validation", async (_request, reply) =>
      reply.code(400).send({
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid request data",
          details: { field: "email" },
        },
      }),
    );

    const response = await app.inject({
      url: "/validation",
      headers: { "accept-language": "ar" },
    });

    expect(response.json().error).toEqual({
      code: "VALIDATION_ERROR",
      message: "بيانات الطلب غير صالحة",
      details: { field: "email" },
    });
  });

  it("does not touch successful responses", async () => {
    const response = await app.inject({
      url: "/plain",
      headers: { "accept-language": "ar" },
    });

    expect(response.json()).toEqual({ status: "ok" });
  });
});
