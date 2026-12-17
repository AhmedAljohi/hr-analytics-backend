import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { SignJWT, jwtVerify } from "jose";

import { db } from "../../db/index.js";
import { users } from "../../db/schema/users.js";
import { rbacService } from "../rbac/rbac.service.js";
import type { AuthenticatedUser } from "../rbac/rbac.types.js";
import type { LoginInput } from "./auth.schema.js";
import { isPasswordTooLong, PASSWORD_LENGTH_MESSAGE } from "./password.js";

const SALT_ROUNDS = 10;

export type LoginSuccessData = {
  accessToken: string;
  user: AuthenticatedUser;
};

export type LoginResult =
  { status: "invalid" } | { status: "inactive" } | { status: "success"; data: LoginSuccessData };

function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error("JWT_SECRET must be set to at least 16 characters");
  }
  return new TextEncoder().encode(secret);
}

export async function hashPassword(password: string): Promise<string> {
  if (isPasswordTooLong(password)) {
    throw new Error(PASSWORD_LENGTH_MESSAGE);
  }
  return bcrypt.hash(password, SALT_ROUNDS);
}

export async function verifyPassword(password: string, passwordHash: string): Promise<boolean> {
  return bcrypt.compare(password, passwordHash);
}

export async function signAccessToken(userId: string): Promise<string> {
  return new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(process.env.JWT_EXPIRES_IN ?? "1d")
    .sign(getJwtSecret());
}

export async function verifyAccessToken(token: string): Promise<string | null> {
  // Resolve configuration outside the catch: a missing/invalid secret is a server fault,
  // not an invalid token.
  const secret = getJwtSecret();
  try {
    const { payload } = await jwtVerify(token, secret);
    return typeof payload.sub === "string" ? payload.sub : null;
  } catch {
    return null;
  }
}

export function createAuthService(database: typeof db = db) {
  return {
    async login(input: LoginInput): Promise<LoginResult> {
      const email = input.email.trim().toLowerCase();

      const [user] = await database
        .select({
          id: users.id,
          email: users.email,
          passwordHash: users.passwordHash,
          isActive: users.isActive,
        })
        .from(users)
        .where(eq(users.email, email))
        .limit(1);

      if (!user?.passwordHash || !(await verifyPassword(input.password, user.passwordHash))) {
        return { status: "invalid" };
      }

      if (!user.isActive) {
        return { status: "inactive" };
      }

      const authUser = await rbacService.getUserAccess(user.id);
      if (!authUser) {
        return { status: "invalid" };
      }

      const accessToken = await signAccessToken(user.id);
      return { status: "success", data: { accessToken, user: authUser } };
    },
  };
}

export const authService = createAuthService();

export const loginUser = (input: LoginInput) => authService.login(input);
