import "server-only";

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

export function getAdminDatabase() {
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

export function readWorkspaceSection(accountId: string, section: string) {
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

export function writeWorkspaceSection(accountId: string, section: string, value: unknown) {
  getAdminDatabase()
    .prepare(`INSERT INTO account_workspace_data (account_id, section, data_json, updated_at)
              VALUES (?, ?, ?, ?)
              ON CONFLICT(account_id, section) DO UPDATE SET
                data_json = excluded.data_json, updated_at = excluded.updated_at`)
    .run(accountId, section, JSON.stringify(value), Date.now());
}

export function findAdminByUsername(username: string) {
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

export function findAdminById(id: string, sessionExpiresAt: number) {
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

export function updateAdminAccountProfile(id: string, username: string, email: string | null) {
  try {
    const result = getAdminDatabase()
      .prepare("UPDATE admin_accounts SET username = ?, email = ? WHERE id = ?")
      .run(username, email, id);
    return result.changes > 0;
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "SQLITE_CONSTRAINT_UNIQUE") {
      return false;
    }
    throw error;
  }
}

export function updateAdminAccountDetails(
  id: string,
  username: string,
  email: string | null,
  profileName: string,
  avatarDataUrl: string,
) {
  try {
    const result = getAdminDatabase()
      .prepare(
        "UPDATE admin_accounts SET username = ?, email = ?, profile_name = ?, avatar_data_url = ? WHERE id = ?",
      )
      .run(username, email, profileName || null, avatarDataUrl || null, id);
    return result.changes > 0;
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "SQLITE_CONSTRAINT_UNIQUE") {
      return false;
    }
    throw error;
  }
}

export function updateAdminPassword(id: string, passwordSalt: string, passwordHash: string) {
  const result = getAdminDatabase()
    .prepare("UPDATE admin_accounts SET password_salt = ?, password_hash = ? WHERE id = ?")
    .run(passwordSalt, passwordHash, id);
  return result.changes > 0;
}

export function insertAdminAccount(account: AdminAccount) {
  try {
    getAdminDatabase()
      .prepare(
        `INSERT INTO admin_accounts
          (id, username, email, password_salt, password_hash, created_at)
         VALUES (@id, @username, @email, @passwordSalt, @passwordHash, @createdAt)`,
      )
      .run(account);
    return true;
  } catch (error) {
    if (
      error instanceof Error &&
      "code" in error &&
      error.code === "SQLITE_CONSTRAINT_UNIQUE"
    ) {
      return false;
    }

    throw error;
  }
}

export function isRateLimited(subjects: string[], now = Date.now()) {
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

export function recordFailedAttempts(subjects: string[], now = Date.now()) {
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

export function clearRateLimits(subjects: string[]) {
  const statement = getAdminDatabase().prepare(
    "DELETE FROM auth_rate_limits WHERE subject = ?",
  );
  const clear = getAdminDatabase().transaction(() => {
    for (const subject of subjects) statement.run(subject);
  });

  clear.immediate();
}
