"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  changeAdminAccountPassword,
  clearAdminSession,
  clearRateLimits,
  createPasswordResetToken,
  createAdminSession,
  getAuthRateLimitSubjects,
  isAdminAuthConfigured,
  isRateLimited,
  registerAdminAccount,
  recordFailedAttempts,
  resetAdminPasswordWithToken,
  verifyAdminCredentials,
  getAdminSessionUser,
  type AdminProfile,
} from "@/lib/admin-auth";
import {
  deletePasswordResetToken,
  findAdminByEmail,
  storePasswordResetToken,
  updateAdminAccountDetails,
  writeWorkspaceSection,
} from "@/lib/admin-db";
import {
  getPasswordResetEmailConfig,
  sendPasswordResetEmail,
} from "@/lib/password-reset-email";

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
    return { error: "Account registration is not configured on this server." };
  }

  const rawUsername = formData.get("username");
  const rawEmail = formData.get("email");
  const password = formData.get("password");
  const requestHeaders = await headers();
  const clientAddress = getClientAddress(
    requestHeaders.get("x-real-ip"),
    requestHeaders.get("x-forwarded-for"),
  );
  const username =
    typeof rawUsername === "string" ? rawUsername.trim().toLowerCase() : "";
  const email = typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : "";
  const rateLimitSubjects = getAuthRateLimitSubjects("registration", clientAddress, username);

  if (await isRateLimited(rateLimitSubjects)) {
    return { error: "Too many signup attempts. Try again in 15 minutes." };
  }

  const validUsername = /^[a-z0-9._-]{3,32}$/.test(username);
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254;
  const validPassword = typeof password === "string" && password.length >= 8 && password.length <= 128;

  if (!validUsername || !validEmail || !validPassword) {
    await recordFailedAttempts(rateLimitSubjects);
    return { error: "Use a valid email, a 3–32 character username and a password of at least 8 characters." };
  }

  const account = await registerAdminAccount(username, email, password);
  if (!account) {
    await recordFailedAttempts(rateLimitSubjects);
    return { error: "That username or email is already registered." };
  }

  await clearRateLimits(rateLimitSubjects);
  await createAdminSession(account.id);
  redirect("/");
}

export async function loginAdmin(
  _previousState: AdminAuthState,
  formData: FormData,
): Promise<AdminAuthState> {
  if (!isAdminAuthConfigured()) {
    return { error: "Account login is not configured on this server." };
  }

  const rawUsername = formData.get("identifier") ?? formData.get("username");
  const password = formData.get("password");
  const requestHeaders = await headers();
  const clientAddress = getClientAddress(
    requestHeaders.get("x-real-ip"),
    requestHeaders.get("x-forwarded-for"),
  );
  const identifier = typeof rawUsername === "string" ? rawUsername.trim().toLowerCase() : "";
  const rateLimitSubjects = getAuthRateLimitSubjects("login", clientAddress, identifier || "invalid-identifier");

  if (await isRateLimited(rateLimitSubjects)) {
    return { error: "Too many attempts. Try again in 15 minutes." };
  }

  const validInput = identifier.length >= 3 && identifier.length <= 254 && typeof password === "string" && password.length >= 4 && password.length <= 128;
  const account = validInput ? await verifyAdminCredentials(identifier, password) : null;

  if (!account) {
    await recordFailedAttempts(rateLimitSubjects);
    return { error: "Incorrect username or password." };
  }

  await clearRateLimits(rateLimitSubjects);
  await createAdminSession(account.id);
  redirect("/");
}

export type PasswordResetRequestState = {
  message?: string;
  error?: string;
};

const passwordResetRequestMessage =
  "If an account matches that email, password reset instructions will be sent. Check your inbox and spam folder.";

export async function requestPasswordReset(
  _previousState: PasswordResetRequestState,
  formData: FormData,
): Promise<PasswordResetRequestState> {
  if (!isAdminAuthConfigured()) {
    return { error: "Password recovery is not available on this server." };
  }
  const emailConfig = getPasswordResetEmailConfig();
  if (!emailConfig) {
    return { error: "Password recovery email is not configured on this server." };
  }

  const rawEmail = formData.get("email");
  const email = typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return { error: "Enter a valid email address." };
  }

  const requestHeaders = await headers();
  const clientAddress = getClientAddress(
    requestHeaders.get("x-real-ip"),
    requestHeaders.get("x-forwarded-for"),
  );
  const rateLimitSubjects = getAuthRateLimitSubjects(
    "password-reset",
    clientAddress,
    email,
  );
  if (await isRateLimited(rateLimitSubjects)) {
    return { error: "Too many recovery requests. Try again in 15 minutes." };
  }
  await recordFailedAttempts(rateLimitSubjects);

  const account = await findAdminByEmail(email);
  if (!account?.email) return { message: passwordResetRequestMessage };

  const { token, tokenHash } = createPasswordResetToken();
  const now = Date.now();
  await storePasswordResetToken(account.id, tokenHash, now, now + 30 * 60 * 1000);
  try {
    await sendPasswordResetEmail(emailConfig, account.email, token);
  } catch (error) {
    console.error("Password reset email delivery failed.", error);
    try {
      await deletePasswordResetToken(tokenHash);
    } catch (cleanupError) {
      console.error("Could not invalidate the unsent password reset token.", cleanupError);
    }
  }

  return { message: passwordResetRequestMessage };
}

export type ResetPasswordState = {
  message?: string;
  error?: string;
};

export async function resetPassword(
  _previousState: ResetPasswordState,
  formData: FormData,
): Promise<ResetPasswordState> {
  if (!isAdminAuthConfigured()) {
    return { error: "Password reset is not available on this server." };
  }

  const token = formData.get("token");
  const password = formData.get("password");
  const confirmPassword = formData.get("confirmPassword");
  if (typeof token !== "string" || typeof password !== "string" || typeof confirmPassword !== "string") {
    return { error: "This password reset link is invalid or has expired. Request a new one." };
  }
  if (password.length < 8 || password.length > 128) {
    return { error: "Your new password must be 8–128 characters long." };
  }
  if (password !== confirmPassword) {
    return { error: "The new passwords do not match." };
  }

  if (!(await resetAdminPasswordWithToken(token, password))) {
    return { error: "This password reset link is invalid or has expired. Request a new one." };
  }

  await clearAdminSession();
  return { message: "Password updated. You can now sign in." };
}


export type AccountProfileUpdateResult = {
  profile?: AdminProfile;
  error?: string;
};

export async function updateAccountProfile(input: {
  username: string;
  email: string;
  profileName?: string;
  avatarDataUrl?: string;
}): Promise<AccountProfileUpdateResult> {
  if (!isAdminAuthConfigured()) return { error: "Account updates are not configured." };

  const current = await getAdminSessionUser();
  if (!current) return { error: "Please sign in again to update your profile." };

  const username = input.username.trim().toLowerCase();
  const rawEmail = input.email.trim().toLowerCase();
  const email = rawEmail || null;
  if (!/^[a-z0-9._-]{3,32}$/.test(username)) {
    return { error: "Use a 3–32 character username with letters, numbers, dots, underscores or hyphens." };
  }
  if (email && (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254)) {
    return { error: "Enter a valid email address." };
  }
  if (!(await updateAdminAccountDetails(
    current.id,
    username,
    email,
    input.profileName?.trim() ?? current.profileName ?? "",
    input.avatarDataUrl ?? current.avatarDataUrl ?? "",
  ))) {
    return { error: "That username or email is already in use." };
  }

  return {
    profile: {
      id: current.id,
      username,
      email,
      profileName: input.profileName?.trim() || null,
      avatarDataUrl: input.avatarDataUrl || null,
    },
  };
}


export type PasswordChangeResult = {
  success?: boolean;
  error?: string;
};

export async function changeAccountPassword(input: {
  currentPassword: string;
  newPassword: string;
}): Promise<PasswordChangeResult> {
  if (!isAdminAuthConfigured()) return { error: "Password updates are not configured." };
  const profile = await getAdminSessionUser();
  if (!profile) return { error: "Please sign in again to update your password." };
  if (input.currentPassword.length < 4 || input.currentPassword.length > 128) {
    return { error: "Enter your current password." };
  }
  if (input.newPassword.length < 8 || input.newPassword.length > 128) {
    return { error: "Your new password must be 8–128 characters long." };
  }

  const result = await changeAdminAccountPassword(
    profile.id,
    input.currentPassword,
    input.newPassword,
  );
  if (result === "invalid-current-password") {
    return { error: "Your current password is incorrect." };
  }
  if (result === "account-not-found") {
    return { error: "Your account was not found. Please sign in again." };
  }
  return { success: true };
}

export async function saveWorkspaceSection(
  section: "dashboard" | "settings",
  value: unknown,
): Promise<{ success: boolean; error?: string }> {
  if (!isAdminAuthConfigured()) return { success: false, error: "Workspace storage is not configured." };
  const profile = await getAdminSessionUser();
  if (!profile) return { success: false, error: "Your session expired. Sign in again to save changes." };
  let serialized: string;
  try {
    serialized = JSON.stringify(value);
  } catch {
    return { success: false, error: "This change could not be saved." };
  }
  if (serialized.length > 5_000_000) return { success: false, error: "This workspace is too large to save." };
  await writeWorkspaceSection(profile.id, section, JSON.parse(serialized) as unknown);
  return { success: true };
}

export async function logoutAdmin() {
  await clearAdminSession();
  redirect("/login");
}
