import "server-only";

export type PasswordResetEmailConfig = {
  apiKey: string;
  from: string;
  baseUrl: string;
};

export function getPasswordResetEmailConfig(): PasswordResetEmailConfig | null {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.PASSWORD_RESET_EMAIL_FROM?.trim();
  const configuredBaseUrl = process.env.APP_BASE_URL?.trim();
  if (!apiKey || !from || !configuredBaseUrl) return null;

  let baseUrl: URL;
  try {
    baseUrl = new URL(configuredBaseUrl);
  } catch {
    return null;
  }

  if (
    (baseUrl.protocol !== "https:" &&
      !(process.env.NODE_ENV !== "production" && baseUrl.protocol === "http:")) ||
    baseUrl.username ||
    baseUrl.password ||
    baseUrl.pathname !== "/" ||
    baseUrl.search ||
    baseUrl.hash
  ) {
    return null;
  }

  return { apiKey, from, baseUrl: baseUrl.origin };
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

export async function sendPasswordResetEmail(
  config: PasswordResetEmailConfig,
  email: string,
  token: string,
) {
  const resetUrl = new URL("/reset-password", config.baseUrl);
  resetUrl.searchParams.set("token", token);
  const link = resetUrl.toString();
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: config.from,
      to: [email],
      subject: "Reset your MetricFlow password",
      text: `Use this link to reset your MetricFlow password. It expires in 30 minutes and can only be used once:\n\n${link}\n\nIf you did not request a password reset, you can ignore this email.`,
      html: `<p>Use this link to reset your MetricFlow password. It expires in 30 minutes and can only be used once.</p><p><a href="${escapeHtml(link)}">Reset password</a></p><p>If you did not request a password reset, you can ignore this email.</p>`,
    }),
    signal: AbortSignal.timeout(10_000),
  });

  if (!response.ok) {
    throw new Error(`Password reset email provider returned ${response.status}.`);
  }
}
