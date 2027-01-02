import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import Database from "better-sqlite3";
import { chmodSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

export type AdminAccount = {
  id: string;
  username: string;
  email: string | null;
  profileName: string | null;
  avatarDataUrl: string | null;
  passwordSalt: string;
  passwordHash: string;
  createdAt: number;
};

let database: Database.Database | undefined;
let supabase: SupabaseClient | undefined;

const supabaseColumns =
  "id, username, email, password_salt, password_hash, created_at, profile_name, avatar_data_url";

function hasSupabaseConfiguration() {
  return Boolean(
    process.env.SUPABASE_URL?.trim() &&
      process.env.SUPABASE_SERVICE_ROLE_KEY?.trim(),
  );
}

export function isAdminDatabaseConfigured() {
  const hasUrl = Boolean(process.env.SUPABASE_URL?.trim());
  const hasServiceKey = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY?.trim());
  if (hasUrl !== hasServiceKey) return false;
  return hasUrl || process.env.NODE_ENV !== "production";
}

function getStorageBackend(): "sqlite" | "supabase" {
  const hasUrl = Boolean(process.env.SUPABASE_URL?.trim());
  const hasServiceKey = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY?.trim());
  if (hasUrl !== hasServiceKey) {
    throw new Error(
      "Both SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be configured.",
    );
  }
  if (hasSupabaseConfiguration()) return "supabase";
  if (process.env.NODE_ENV === "production") {
    throw new Error("Supabase database configuration is required in production.");
  }
  return "sqlite";
}

function getSupabaseClient() {
  if (supabase) return supabase;
  const url = process.env.SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceRoleKey) {
    throw new Error("Supabase database configuration is incomplete.");
  }

  supabase = createClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: false,
    },
  });
  return supabase;
}

function throwSupabaseError(error: { message: string }, operation: string): never {
  throw new Error(`Supabase ${operation} failed: ${error.message}`);
}

function isUniqueConstraintError(error: unknown) {
  if (typeof error !== "object" || error === null || !("code" in error)) {
    return false;
  }
  return (
    error.code === "SQLITE_CONSTRAINT_UNIQUE" ||
    error.code === "23505"
  );
}

function mapSupabaseAdmin(row: {
  id: string;
  username: string;
  email: string | null;
  password_salt: string;
  password_hash: string;
  created_at: number;
  profile_name: string | null;
  avatar_data_url: string | null;
}): AdminAccount {
  return {
    id: row.id,
    username: row.username,
    email: row.email,
    passwordSalt: row.password_salt,
    passwordHash: row.password_hash,
    createdAt: Number(row.created_at),
    profileName: row.profile_name,
    avatarDataUrl: row.avatar_data_url,
  };
}

export function getAdminDatabase() {
  if (getStorageBackend() !== "sqlite") {
    throw new Error("SQLite is only available as the local development database.");
  }
  if (database) return database;

  const configuredPath = process.env.ADMIN_DATABASE_PATH?.trim();
  const filePath = configuredPath
    ? resolve(/* turbopackIgnore: true */ configuredPath)
    : join(process.cwd(), ".data", "admin.sqlite");
  mkdirSync(dirname(filePath), { recursive: true, mode: 0o700 });

  database = new Database(filePath);
  database.pragma("journal_mode = WAL");
  database.pragma("foreign_keys = ON");
  database.exec(`
    CREATE TABLE IF NOT EXISTS admin_accounts (
      id TEXT PRIMARY KEY NOT NULL,
      username TEXT NOT NULL COLLATE NOCASE UNIQUE,
      password_salt TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS auth_rate_limits (
      subject TEXT PRIMARY KEY NOT NULL,
      attempts INTEGER NOT NULL,
      window_started_at INTEGER NOT NULL,
      blocked_until INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS account_workspace_data (
      account_id TEXT NOT NULL REFERENCES admin_accounts(id) ON DELETE CASCADE,
      section TEXT NOT NULL,
      data_json TEXT NOT NULL,
      updated_at INTEGER NOT NULL,
      PRIMARY KEY (account_id, section)
    );

    CREATE TABLE IF NOT EXISTS password_reset_tokens (
      token_hash TEXT PRIMARY KEY NOT NULL,
      account_id TEXT NOT NULL REFERENCES admin_accounts(id) ON DELETE CASCADE,
      created_at INTEGER NOT NULL,
      expires_at INTEGER NOT NULL,
      used_at INTEGER
    );

    CREATE INDEX IF NOT EXISTS password_reset_tokens_account_id_idx
      ON password_reset_tokens (account_id);
  `);

  const accountColumns = database.prepare("PRAGMA table_info(admin_accounts)").all() as Array<{ name: string }>;
  if (!accountColumns.some((column) => column.name === "email")) {
    database.exec("ALTER TABLE admin_accounts ADD COLUMN email TEXT");
  }
  if (!accountColumns.some((column) => column.name === "profile_name")) {
    database.exec("ALTER TABLE admin_accounts ADD COLUMN profile_name TEXT");
  }
  if (!accountColumns.some((column) => column.name === "avatar_data_url")) {
    database.exec("ALTER TABLE admin_accounts ADD COLUMN avatar_data_url TEXT");
  }
  database.exec("CREATE UNIQUE INDEX IF NOT EXISTS admin_accounts_email_unique ON admin_accounts (email COLLATE NOCASE) WHERE email IS NOT NULL AND email <> ''");

  try {
    chmodSync(filePath, 0o600);
  } catch {
    database.close();
    database = undefined;
    throw new Error("Could not secure the admin database file permissions.");
  }

  return database;
}

export async function checkAdminDatabase() {
  if (getStorageBackend() === "supabase") {
    const { error } = await getSupabaseClient()
      .from("admin_accounts")
      .select("id")
      .limit(1);
    if (error) throwSupabaseError(error, "health check");
    return;
  }
  getAdminDatabase().prepare("SELECT 1").get();
}

export async function readWorkspaceSection(
  accountId: string,
  section: string,
): Promise<unknown | null> {
  if (getStorageBackend() === "supabase") {
    const { data, error } = await getSupabaseClient()
      .from("account_workspace_data")
      .select("data_json")
      .eq("account_id", accountId)
      .eq("section", section)
      .maybeSingle();
    if (error) throwSupabaseError(error, "workspace read");
    return data?.data_json ?? null;
  }

  const row = getAdminDatabase()
    .prepare("SELECT data_json AS dataJson FROM account_workspace_data WHERE account_id = ? AND section = ?")
    .get(accountId, section) as { dataJson: string } | undefined;
  if (!row) return null;
  try {
    return JSON.parse(row.dataJson) as unknown;
  } catch {
    return null;
  }
}

export async function writeWorkspaceSection(
  accountId: string,
  section: string,
  value: unknown,
) {
  if (getStorageBackend() === "supabase") {
    const { error } = await getSupabaseClient()
      .from("account_workspace_data")
      .upsert(
        {
          account_id: accountId,
          section,
          data_json: value,
          updated_at: Date.now(),
        },
        { onConflict: "account_id,section" },
      );
    if (error) throwSupabaseError(error, "workspace write");
    return;
  }

  getAdminDatabase()
    .prepare(`INSERT INTO account_workspace_data (account_id, section, data_json, updated_at)
              VALUES (?, ?, ?, ?)
              ON CONFLICT(account_id, section) DO UPDATE SET
                data_json = excluded.data_json, updated_at = excluded.updated_at`)
    .run(accountId, section, JSON.stringify(value), Date.now());
}

export async function findAdminByUsername(
  username: string,
): Promise<AdminAccount | undefined> {
  if (getStorageBackend() === "supabase") {
    const normalized = username.toLowerCase();
    const client = getSupabaseClient();
    const byUsername = await client
      .from("admin_accounts")
      .select(supabaseColumns)
      .eq("username", normalized)
      .maybeSingle();
    if (byUsername.error) throwSupabaseError(byUsername.error, "account lookup");
    if (byUsername.data) return mapSupabaseAdmin(byUsername.data);

    const byEmail = await client
      .from("admin_accounts")
      .select(supabaseColumns)
      .eq("email", normalized)
      .maybeSingle();
    if (byEmail.error) throwSupabaseError(byEmail.error, "account lookup");
    return byEmail.data ? mapSupabaseAdmin(byEmail.data) : undefined;
  }

  return getAdminDatabase()
    .prepare(
      `SELECT id, username, email, password_salt AS passwordSalt,
              password_hash AS passwordHash, created_at AS createdAt,
              profile_name AS profileName, avatar_data_url AS avatarDataUrl
       FROM admin_accounts
       WHERE username = ? COLLATE NOCASE OR email = ? COLLATE NOCASE
       LIMIT 1`,
    )
    .get(username, username) as AdminAccount | undefined;
}

export async function findAdminByEmail(
  email: string,
): Promise<AdminAccount | undefined> {
  const normalized = email.toLowerCase();
  if (getStorageBackend() === "supabase") {
    const { data, error } = await getSupabaseClient()
      .from("admin_accounts")
      .select(supabaseColumns)
      .eq("email", normalized)
      .maybeSingle();
    if (error) throwSupabaseError(error, "account lookup");
    return data ? mapSupabaseAdmin(data) : undefined;
  }

  return getAdminDatabase()
    .prepare(
      `SELECT id, username, email, password_salt AS passwordSalt,
              password_hash AS passwordHash, created_at AS createdAt,
              profile_name AS profileName, avatar_data_url AS avatarDataUrl
       FROM admin_accounts
       WHERE email = ? COLLATE NOCASE
       LIMIT 1`,
    )
    .get(normalized) as AdminAccount | undefined;
}

export async function storePasswordResetToken(
  accountId: string,
  tokenHash: string,
  createdAt: number,
  expiresAt: number,
) {
  if (getStorageBackend() === "supabase") {
    const client = getSupabaseClient();
    const { error: deleteError } = await client
      .from("password_reset_tokens")
      .delete()
      .eq("account_id", accountId);
    if (deleteError) throwSupabaseError(deleteError, "reset-token cleanup");

    const { error } = await client.from("password_reset_tokens").insert({
      token_hash: tokenHash,
      account_id: accountId,
      created_at: createdAt,
      expires_at: expiresAt,
    });
    if (error) throwSupabaseError(error, "reset-token creation");
    return;
  }

  const database = getAdminDatabase();
  const store = database.transaction(() => {
    database
      .prepare(
        "DELETE FROM password_reset_tokens WHERE account_id = ? OR expires_at <= ?",
      )
      .run(accountId, createdAt);
    database
      .prepare(
        "INSERT INTO password_reset_tokens (token_hash, account_id, created_at, expires_at) VALUES (?, ?, ?, ?)",
      )
      .run(tokenHash, accountId, createdAt, expiresAt);
  });
  store.immediate();
}

export async function deletePasswordResetToken(tokenHash: string) {
  if (getStorageBackend() === "supabase") {
    const { error } = await getSupabaseClient()
      .from("password_reset_tokens")
      .delete()
      .eq("token_hash", tokenHash);
    if (error) throwSupabaseError(error, "reset-token cleanup");
    return;
  }

  getAdminDatabase()
    .prepare("DELETE FROM password_reset_tokens WHERE token_hash = ?")
    .run(tokenHash);
}

export async function isPasswordResetTokenValid(
  tokenHash: string,
  now: number,
) {
  if (getStorageBackend() === "supabase") {
    const { data, error } = await getSupabaseClient()
      .from("password_reset_tokens")
      .select("token_hash")
      .eq("token_hash", tokenHash)
      .is("used_at", null)
      .gt("expires_at", now)
      .maybeSingle();
    if (error) throwSupabaseError(error, "reset-token lookup");
    return Boolean(data);
  }

  const row = getAdminDatabase()
    .prepare(
      "SELECT token_hash FROM password_reset_tokens WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?",
    )
    .get(tokenHash, now);
  return Boolean(row);
}

export async function consumePasswordResetToken(
  tokenHash: string,
  passwordSalt: string,
  passwordHash: string,
  now: number,
) {
  if (getStorageBackend() === "supabase") {
    const { data, error } = await getSupabaseClient().rpc(
      "consume_password_reset_token",
      {
        p_token_hash: tokenHash,
        p_password_salt: passwordSalt,
        p_password_hash: passwordHash,
        p_now: now,
      },
    );
    if (error) throwSupabaseError(error, "password reset");
    return data === true;
  }

  const database = getAdminDatabase();
  const consume = database.transaction(() => {
    const token = database
      .prepare(
        "SELECT account_id AS accountId FROM password_reset_tokens WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?",
      )
      .get(tokenHash, now) as { accountId: string } | undefined;
    if (!token) return false;

    const markedUsed = database
      .prepare(
        "UPDATE password_reset_tokens SET used_at = ? WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?",
      )
      .run(now, tokenHash, now);
    if (markedUsed.changes !== 1) return false;

    const updatedAccount = database
      .prepare(
        "UPDATE admin_accounts SET password_salt = ?, password_hash = ? WHERE id = ?",
      )
      .run(passwordSalt, passwordHash, token.accountId);
    if (updatedAccount.changes !== 1) {
      throw new Error("The account associated with the reset token no longer exists.");
    }

    return true;
  });
  return consume.immediate();
}

export async function findAdminById(
  id: string,
  sessionExpiresAt: number,
): Promise<AdminAccount | undefined> {
  if (sessionExpiresAt <= Date.now()) return undefined;
  if (getStorageBackend() === "supabase") {
    const { data, error } = await getSupabaseClient()
      .from("admin_accounts")
      .select(supabaseColumns)
      .eq("id", id)
      .maybeSingle();
    if (error) throwSupabaseError(error, "account lookup");
    return data ? mapSupabaseAdmin(data) : undefined;
  }

  return getAdminDatabase()
    .prepare(
      `SELECT id, username, email, password_salt AS passwordSalt,
              password_hash AS passwordHash, created_at AS createdAt,
              profile_name AS profileName, avatar_data_url AS avatarDataUrl
       FROM admin_accounts
       WHERE id = ? AND ? > CAST(strftime('%s', 'now') AS INTEGER) * 1000`,
    )
    .get(id, sessionExpiresAt) as AdminAccount | undefined;
}

export async function updateAdminAccountProfile(
  id: string,
  username: string,
  email: string | null,
) {
  try {
    if (getStorageBackend() === "supabase") {
      const { data, error } = await getSupabaseClient()
        .from("admin_accounts")
        .update({ username, email })
        .eq("id", id)
        .select("id")
        .maybeSingle();
      if (error) throw error;
      return Boolean(data);
    }

    const result = getAdminDatabase()
      .prepare("UPDATE admin_accounts SET username = ?, email = ? WHERE id = ?")
      .run(username, email, id);
    return result.changes > 0;
  } catch (error) {
    if (isUniqueConstraintError(error)) return false;
    throw error;
  }
}

export async function updateAdminAccountDetails(
  id: string,
  username: string,
  email: string | null,
  profileName: string,
  avatarDataUrl: string,
) {
  try {
    if (getStorageBackend() === "supabase") {
      const { data, error } = await getSupabaseClient()
        .from("admin_accounts")
        .update({
          username,
          email,
          profile_name: profileName || null,
          avatar_data_url: avatarDataUrl || null,
        })
        .eq("id", id)
        .select("id")
        .maybeSingle();
      if (error) throw error;
      return Boolean(data);
    }

    const result = getAdminDatabase()
      .prepare(
        "UPDATE admin_accounts SET username = ?, email = ?, profile_name = ?, avatar_data_url = ? WHERE id = ?",
      )
      .run(username, email, profileName || null, avatarDataUrl || null, id);
    return result.changes > 0;
  } catch (error) {
    if (isUniqueConstraintError(error)) return false;
    throw error;
  }
}

export async function updateAdminPassword(
  id: string,
  passwordSalt: string,
  passwordHash: string,
) {
  if (getStorageBackend() === "supabase") {
    const { data, error } = await getSupabaseClient()
      .from("admin_accounts")
      .update({ password_salt: passwordSalt, password_hash: passwordHash })
      .eq("id", id)
      .select("id")
      .maybeSingle();
    if (error) throwSupabaseError(error, "password update");
    return Boolean(data);
  }

  const result = getAdminDatabase()
    .prepare("UPDATE admin_accounts SET password_salt = ?, password_hash = ? WHERE id = ?")
    .run(passwordSalt, passwordHash, id);
  return result.changes > 0;
}

export async function insertAdminAccount(account: AdminAccount) {
  try {
    if (getStorageBackend() === "supabase") {
      const { error } = await getSupabaseClient().from("admin_accounts").insert({
        id: account.id,
        username: account.username,
        email: account.email,
        password_salt: account.passwordSalt,
        password_hash: account.passwordHash,
        created_at: account.createdAt,
        profile_name: account.profileName,
        avatar_data_url: account.avatarDataUrl,
      });
      if (error) throw error;
      return true;
    }

    getAdminDatabase()
      .prepare(
        `INSERT INTO admin_accounts
          (id, username, email, password_salt, password_hash, created_at)
         VALUES (@id, @username, @email, @passwordSalt, @passwordHash, @createdAt)`,
      )
      .run(account);
    return true;
  } catch (error) {
    if (isUniqueConstraintError(error)) return false;
    throw error;
  }
}

export async function isRateLimited(subjects: string[], now = Date.now()) {
  if (getStorageBackend() === "supabase") {
    const { data, error } = await getSupabaseClient().rpc(
      "is_auth_rate_limited",
      { p_subjects: subjects, p_now: now },
    );
    if (error) throwSupabaseError(error, "rate-limit check");
    return data;
  }

  const selectLimit = getAdminDatabase().prepare(
    "SELECT attempts, window_started_at AS windowStartedAt, blocked_until AS blockedUntil FROM auth_rate_limits WHERE subject = ?",
  );
  const deleteExpired = getAdminDatabase().prepare(
    "DELETE FROM auth_rate_limits WHERE subject = ?",
  );

  return subjects.some((subject) => {
    const limit = selectLimit.get(subject) as
      | {
          attempts: number;
          windowStartedAt: number;
          blockedUntil: number;
        }
      | undefined;

    if (!limit) return false;
    if (limit.blockedUntil > now) return true;
    if (now - limit.windowStartedAt >= 15 * 60 * 1000) {
      deleteExpired.run(subject);
    }

    return false;
  });
}

export async function recordFailedAttempts(
  subjects: string[],
  now = Date.now(),
) {
  if (getStorageBackend() === "supabase") {
    const { error } = await getSupabaseClient().rpc(
      "record_auth_failed_attempts",
      { p_subjects: subjects, p_now: now },
    );
    if (error) throwSupabaseError(error, "failed-attempt recording");
    return;
  }

  const database = getAdminDatabase();
  const selectLimit = database.prepare(
    "SELECT attempts, window_started_at AS windowStartedAt FROM auth_rate_limits WHERE subject = ?",
  );
  const writeLimit = database.prepare(
    `INSERT INTO auth_rate_limits (subject, attempts, window_started_at, blocked_until)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(subject) DO UPDATE SET
       attempts = excluded.attempts,
       window_started_at = excluded.window_started_at,
       blocked_until = excluded.blocked_until`,
  );
  const updateAttempts = database.transaction(() => {
    for (const subject of subjects) {
      const previous = selectLimit.get(subject) as
        | { attempts: number; windowStartedAt: number }
        | undefined;
      const windowIsActive =
        previous && now - previous.windowStartedAt < 15 * 60 * 1000;
      const attempts = windowIsActive ? previous.attempts + 1 : 1;
      const windowStartedAt = windowIsActive ? previous.windowStartedAt : now;
      const blockedUntil = attempts >= 5 ? now + 15 * 60 * 1000 : 0;

      writeLimit.run(subject, attempts, windowStartedAt, blockedUntil);
    }
  });

  updateAttempts.immediate();
}

export async function clearRateLimits(subjects: string[]) {
  if (getStorageBackend() === "supabase") {
    const { error } = await getSupabaseClient().rpc(
      "clear_auth_rate_limits",
      { p_subjects: subjects },
    );
    if (error) throwSupabaseError(error, "rate-limit cleanup");
    return;
  }

  const statement = getAdminDatabase().prepare(
    "DELETE FROM auth_rate_limits WHERE subject = ?",
  );
  const clear = getAdminDatabase().transaction(() => {
    for (const subject of subjects) statement.run(subject);
  });

  clear.immediate();
}
