export const ACCESS_TOKEN_COOKIE = "hr_access_token";

const DEFAULT_MAX_AGE_SECONDS = 24 * 60 * 60;

export function accessTokenCookieOptions() {
  const configured = Number(process.env.COOKIE_MAX_AGE_SECONDS);

  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: Number.isFinite(configured) && configured > 0 ? configured : DEFAULT_MAX_AGE_SECONDS,
  };
}
