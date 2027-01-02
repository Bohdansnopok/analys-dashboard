import { createClient } from "@supabase/supabase-js";
import Database from "better-sqlite3";
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const databasePath = resolve(
  process.env.ADMIN_DATABASE_PATH?.trim() || join(process.cwd(), ".data/admin.sqlite"),
);
const supabaseUrl = process.env.SUPABASE_URL?.trim();
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

if (!supabaseUrl || !serviceRoleKey) {
  throw new Error("Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local first.");
}
if (!existsSync(databasePath)) {
  throw new Error(`The local SQLite database does not exist: ${databasePath}`);
}

const source = new Database(databasePath, { readonly: true });
const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    detectSessionInUrl: false,
    persistSession: false,
  },
});

async function upsertRows(table, rows, onConflict) {
  for (let offset = 0; offset < rows.length; offset += 500) {
    const { error } = await supabase
      .from(table)
      .upsert(rows.slice(offset, offset + 500), { onConflict });
    if (error) throw new Error(`Could not migrate ${table}: ${error.message}`);
  }
}

try {
  const accounts = source
    .prepare(
      `SELECT id, username, email, password_salt, password_hash, created_at,
              profile_name, avatar_data_url
       FROM admin_accounts`,
    )
    .all();
  const rateLimits = source
    .prepare(
      `SELECT subject, attempts, window_started_at, blocked_until
       FROM auth_rate_limits`,
    )
    .all();
  const workspaceRows = source
    .prepare(
      `SELECT account_id, section, data_json, updated_at
       FROM account_workspace_data`,
    )
    .all()
    .map((row) => ({ ...row, data_json: JSON.parse(row.data_json) }));

  await upsertRows("admin_accounts", accounts, "id");
  await upsertRows("auth_rate_limits", rateLimits, "subject");
  await upsertRows("account_workspace_data", workspaceRows, "account_id,section");

  console.log(
    `Migrated ${accounts.length} accounts, ${workspaceRows.length} workspace sections, and ${rateLimits.length} rate-limit rows.`,
  );
} finally {
  source.close();
}
