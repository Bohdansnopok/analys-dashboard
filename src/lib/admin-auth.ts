import "server-only";

import {
  createHash,
  createHmac,
  randomBytes,
  randomUUID,
  scrypt,
  timingSafeEqual,
} from "node:crypto";
import { cookies } from "next/headers";
import {
  clearRateLimits,
  consumePasswordResetToken,
  findAdminById,
  findAdminByUsername,
  isPasswordResetTokenValid,
  isAdminDatabaseConfigured,
  insertAdminAccount,
  isRateLimited,
  recordFailedAttempts,
  type AdminAccount,
  updateAdminPassword,
} from "@/lib/admin-db";

const SESSION_COOKIE = "admin_session";
const SESSION_DURATION_SECONDS = 60 * 60 * 24 * 30;
const PASSWORD_KEY_LENGTH = 64;
const DUMMY_SALT = Buffer.alloc(16, 0x7a);

export type AdminProfile = {
  id: string;
  username: string;
  email: string | null;
  profileName: string | null;
  avatarDataUrl: string | null;
};

function getSessionSecret() {
  const secret = process.env.ADMIN_SESSION_SECRET;
  return secret && secret.length >= 32 ? secret : null;
}

export function isAdminAuthConfigured() {
  return getSessionSecret() !== null && isAdminDatabaseConfigured();
}

function derivePasswordKey(password: string, salt: Buffer) {
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(
      password,
      salt,
      PASSWORD_KEY_LENGTH,
      { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 },
      (error, derivedKey) => {
        if (error) {
          reject(error);
          return;
        }

        resolve(Buffer.from(derivedKey));
      },
    );
  });
}

export async function registerAdminAccount(username: string, email: string, password: string) {
  const salt = randomBytes(16);
  const passwordHash = await derivePasswordKey(password, salt);
  const account: AdminAccount = {
    id: randomUUID(),
    username,
    email,
    profileName: null,
    avatarDataUrl: null,
    passwordSalt: salt.toString("base64url"),
    passwordHash: passwordHash.toString("base64url"),
    createdAt: Date.now(),
  };

  return (await insertAdminAccount(account))
    ? { id: account.id, username, email }
    : null;
}

export async function verifyAdminCredentials(
  username: string,
  password: string,
): Promise<AdminProfile | null> {
  const account = await findAdminByUsername(username);
  const salt = account
    ? Buffer.from(account.passwordSalt, "base64url")
    : DUMMY_SALT;
  const candidateHash = await derivePasswordKey(password, salt);
  const expectedHash = account
    ? Buffer.from(account.passwordHash, "base64url")
    : Buffer.alloc(PASSWORD_KEY_LENGTH);
  const passwordsMatch = timingSafeEqual(candidateHash, expectedHash);

  return account && passwordsMatch
    ? {
        id: account.id,
        username: account.username,
        email: account.email,
        profileName: account.profileName,
        avatarDataUrl: account.avatarDataUrl,
      }
    : null;
}

export function createPasswordResetToken() {
  const token = randomBytes(32).toString("base64url");
  return { token, tokenHash: hashPasswordResetToken(token) };
}

function hashPasswordResetToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function resetAdminPasswordWithToken(
  token: string,
  newPassword: string,
) {
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return false;
  const tokenHash = hashPasswordResetToken(token);
  const now = Date.now();
  if (!(await isPasswordResetTokenValid(tokenHash, now))) return false;

  const salt = randomBytes(16);
  const passwordHash = await derivePasswordKey(newPassword, salt);
  return consumePasswordResetToken(
    tokenHash,
    salt.toString("base64url"),
    passwordHash.toString("base64url"),
    now,
  );
}

export async function changeAdminAccountPassword(
  accountId: string,
  currentPassword: string,
  newPassword: string,
): Promise<"updated" | "invalid-current-password" | "account-not-found"> {
  const account = await findAdminById(accountId, Date.now() + 1);
  if (!account) return "account-not-found";
  if (!(await verifyAdminCredentials(account.username, currentPassword))) {
    return "invalid-current-password";
  }

  const salt = randomBytes(16);
  const passwordHash = await derivePasswordKey(newPassword, salt);
  const updated = await updateAdminPassword(
    accountId,
    salt.toString("base64url"),
    passwordHash.toString("base64url"),
  );
  return updated ? "updated" : "account-not-found";
}

function signSession(payload: string, secret: string) {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

function readSessionToken(token: string, secret: string) {
  const [userId, expiresAtPart, nonce, signature, ...extraParts] =
    token.split(".");
  if (!userId || !expiresAtPart || !nonce || !signature || extraParts.length) {
    return null;
  }

  const expiresAt = Number(expiresAtPart);
  if (!Number.isSafeInteger(expiresAt)) return null;

  const payload = `${userId}.${expiresAtPart}.${nonce}`;
  const expectedSignature = Buffer.from(
    signSession(payload, secret),
    "base64url",
  );
  const providedSignature = Buffer.from(signature, "base64url");
  if (
    providedSignature.length !== expectedSignature.length ||
    !timingSafeEqual(providedSignature, expectedSignature)
  ) {
    return null;
  }

  return { userId, expiresAt };
}

export async function createAdminSession(userId: string) {
  const secret = getSessionSecret();
  if (!secret) throw new Error("Admin session secret is not configured.");

  const expiresAt = Date.now() + SESSION_DURATION_SECONDS * 1000;
  const nonce = randomBytes(24).toString("base64url");
  const payload = `${userId}.${expiresAt}.${nonce}`;
  const value = `${payload}.${signSession(payload, secret)}`;
  const cookieStore = await cookies();

  cookieStore.set(SESSION_COOKIE, "", { path: "/admin", maxAge: 0 });
  cookieStore.set(SESSION_COOKIE, value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_DURATION_SECONDS,
    priority: "high",
  });
}

export async function clearAdminSession() {
  const cookieStore = await cookies();
  for (const path of ["/", "/admin"]) {
    cookieStore.set(SESSION_COOKIE, "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path,
      maxAge: 0,
    });
  }
}

export async function getAdminSessionUser(): Promise<AdminProfile | null> {
  const secret = getSessionSecret();
  if (!secret || !isAdminDatabaseConfigured()) return null;

  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = token ? readSessionToken(token, secret) : null;
  if (!session) return null;

  const account = await findAdminById(session.userId, session.expiresAt);
  return account
    ? {
        id: account.id,
        username: account.username,
        email: account.email,
        profileName: account.profileName,
        avatarDataUrl: account.avatarDataUrl,
      }
    : null;
}

export function getAuthRateLimitSubjects(
  scope: "login" | "registration" | "password-reset",
  address: string,
  identifier?: string,
) {
  const secret = getSessionSecret() ?? "unconfigured-admin-session-secret";
  const addressHash = createHmac("sha256", secret)
    .update(address || "unknown")
    .digest("hex");
  const subjects = [`${scope}:address:${addressHash}`];

  if (identifier) {
    const identifierValue =
      scope === "password-reset"
        ? createHmac("sha256", secret).update(identifier.toLowerCase()).digest("hex")
        : identifier;
    subjects.push(`${scope}:username:${identifierValue}`);
  }
  return subjects;
}

export { clearRateLimits, isRateLimited, recordFailedAttempts };
