"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  clearAdminSession,
  clearRateLimits,
  createAdminSession,
  getAuthRateLimitSubjects,
  isAdminAuthConfigured,
  isRateLimited,
  registerAdminAccount,
  recordFailedAttempts,
  verifyAdminCredentials,
} from "@/lib/admin-auth";

export type AdminAuthState = {
  error?: string;
};

function getClientAddress(address: string | null, forwardedFor: string | null) {
  return (address ?? forwardedFor?.split(",")[0] ?? "unknown")
    .trim()
    .slice(0, 128);
}

export async function registerAdmin(
  _previousState: AdminAuthState,
  formData: FormData,
): Promise<AdminAuthState> {
  if (!isAdminAuthConfigured()) {
    return { error: "Admin signup is not configured on this server." };
  }

  const rawUsername = formData.get("username");
  const password = formData.get("password");
  const requestHeaders = await headers();
  const clientAddress = getClientAddress(
    requestHeaders.get("x-real-ip"),
    requestHeaders.get("x-forwarded-for"),
  );
  const username =
    typeof rawUsername === "string" ? rawUsername.trim().toLowerCase() : "";
  const rateLimitSubjects = getAuthRateLimitSubjects(
    "registration",
    clientAddress,
  );

  if (isRateLimited(rateLimitSubjects)) {
    return { error: "Too many signup attempts. Try again in 15 minutes." };
  }

  const validUsername = /^[a-z0-9._-]{3,32}$/.test(username);
  const validPassword =
    typeof password === "string" &&
    password.length >= 4 &&
    password.length <= 128;

  if (!validUsername || !validPassword) {
    recordFailedAttempts(rateLimitSubjects);
    return {
      error:
        "Use a 3–32 character username and a password of at least 4 characters.",
    };
  }

  const account = await registerAdminAccount(username, password);
  if (!account) {
    recordFailedAttempts(rateLimitSubjects);
    return { error: "That username is already taken." };
  }

  clearRateLimits(rateLimitSubjects);
  await createAdminSession(account.id);
  redirect("/admin");
}

export async function loginAdmin(
  _previousState: AdminAuthState,
  formData: FormData,
): Promise<AdminAuthState> {
  if (!isAdminAuthConfigured()) {
    return { error: "Admin login is not configured on this server." };
  }

  const rawUsername = formData.get("username");
  const password = formData.get("password");
  const requestHeaders = await headers();
  const clientAddress = getClientAddress(
    requestHeaders.get("x-real-ip"),
    requestHeaders.get("x-forwarded-for"),
  );
  const username =
    typeof rawUsername === "string" ? rawUsername.trim().toLowerCase() : "";
  const rateLimitSubjects = getAuthRateLimitSubjects(
    "login",
    clientAddress,
    username || "invalid-username",
  );

  if (isRateLimited(rateLimitSubjects)) {
    return { error: "Too many attempts. Try again in 15 minutes." };
  }

  const validInput =
    /^[a-z0-9._-]{3,32}$/.test(username) &&
    typeof password === "string" &&
    password.length <= 128;
  const account = validInput
    ? await verifyAdminCredentials(username, password)
    : null;

  if (!account) {
    recordFailedAttempts(rateLimitSubjects);
    return { error: "Incorrect username or password." };
  }

  clearRateLimits(rateLimitSubjects);
  await createAdminSession(account.id);
  redirect("/admin");
}

export async function logoutAdmin() {
  await clearAdminSession();
  redirect("/admin/login");
}
