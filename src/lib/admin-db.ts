import "server-only";

import Database from "better-sqlite3";
import { chmodSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

export type AdminAccount = {
  id: string;
  username: string;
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
  `);

  try {
    chmodSync(filePath, 0o600);
  } catch {
    database.close();
    database = undefined;
    throw new Error("Could not secure the admin database file permissions.");
  }

  return database;
}

export function findAdminByUsername(username: string) {
  return getAdminDatabase()
    .prepare(
      `SELECT id, username, password_salt AS passwordSalt,
              password_hash AS passwordHash, created_at AS createdAt
       FROM admin_accounts
       WHERE username = ?`,
    )
    .get(username) as AdminAccount | undefined;
}

export function findAdminById(id: string, sessionExpiresAt: number) {
  return getAdminDatabase()
    .prepare(
      `SELECT id, username, password_salt AS passwordSalt,
              password_hash AS passwordHash, created_at AS createdAt
       FROM admin_accounts
       WHERE id = ? AND ? > CAST(strftime('%s', 'now') AS INTEGER) * 1000`,
    )
    .get(id, sessionExpiresAt) as AdminAccount | undefined;
}

export function insertAdminAccount(account: AdminAccount) {
  try {
    getAdminDatabase()
      .prepare(
        `INSERT INTO admin_accounts
          (id, username, password_salt, password_hash, created_at)
         VALUES (@id, @username, @passwordSalt, @passwordHash, @createdAt)`,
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
