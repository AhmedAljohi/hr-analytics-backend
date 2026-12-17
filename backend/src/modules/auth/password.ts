import bcrypt from "bcryptjs";

/**
 * bcrypt only uses the first 72 UTF-8 bytes of a password. Reject longer input
 * so two different passwords cannot authenticate the same account.
 */
export function isPasswordTooLong(password: string): boolean {
  return bcrypt.truncates(password);
}

export const PASSWORD_LENGTH_MESSAGE = "Password must be at most 72 bytes";
