import type { FastifyRequest } from "fastify";

export type Locale = "ar" | "en";

/**
 * Stable error codes are the API contract; only the human-readable message is localized.
 * English is the default, so clients that do not ask for Arabic see unchanged responses.
 */
const ARABIC_ERROR_MESSAGES: Record<string, string> = {
  VALIDATION_ERROR: "بيانات الطلب غير صالحة",
  UNAUTHORIZED: "مطلوب المصادقة",
  FORBIDDEN: "الصلاحيات غير كافية",
  INVALID_CREDENTIALS: "البريد الإلكتروني أو كلمة المرور غير صحيحة",
  ACCOUNT_INACTIVE: "الحساب غير نشط",
  INTERNAL_SERVER_ERROR: "حدث خطأ غير متوقع",
  DEPARTMENT_NOT_FOUND: "القسم غير موجود",
  DEPARTMENT_ALREADY_EXISTS: "يوجد قسم بنفس الاسم بالفعل",
  JOB_TITLE_NOT_FOUND: "المسمى الوظيفي غير موجود",
  JOB_TITLE_ALREADY_EXISTS: "يوجد مسمى وظيفي بنفس الاسم بالفعل",
  EMPLOYEE_NOT_FOUND: "الموظف غير موجود",
  EMPLOYEE_ALREADY_EXISTS: "رقم الموظف أو البريد الإلكتروني مستخدم بالفعل",
  INVALID_REFERENCE: "المستخدم أو القسم أو المسمى الوظيفي المحدد غير موجود",
};

export function resolveLocale(acceptLanguage?: string | string[]): Locale {
  const header = Array.isArray(acceptLanguage) ? acceptLanguage[0] : acceptLanguage;
  return header?.trim().toLowerCase().startsWith("ar") ? "ar" : "en";
}

type ErrorBody = {
  error?: { code?: unknown; message?: unknown; details?: unknown };
};

function isErrorBody(value: unknown): value is ErrorBody {
  if (typeof value !== "object" || value === null) return false;
  const error = (value as ErrorBody).error;
  return typeof error === "object" && error !== null;
}

export function localizeErrorPayload(request: FastifyRequest, payload: unknown): unknown {
  if (resolveLocale(request.headers["accept-language"]) !== "ar") {
    return payload;
  }

  if (typeof payload !== "string") {
    return payload;
  }

  let body: unknown;
  try {
    body = JSON.parse(payload);
  } catch {
    return payload;
  }

  if (!isErrorBody(body) || typeof body.error?.code !== "string") {
    return payload;
  }

  const message = ARABIC_ERROR_MESSAGES[body.error.code];
  if (!message) {
    return payload;
  }

  return JSON.stringify({
    ...body,
    error: { ...body.error, message },
  });
}
