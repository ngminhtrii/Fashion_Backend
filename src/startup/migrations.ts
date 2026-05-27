import fs from "node:fs/promises";
import path from "node:path";

import yaml from "js-yaml";
import { pool } from "../config/database";

type LiquibaseMasterYaml = {
  databaseChangeLog?: Array<{
    include?: { file: string; relativeToChangelogFile?: boolean };
  }>;
};

type LiquibaseIncludedYaml = {
  databaseChangeLog?: Array<{
    changeSet?: {
      changes?: Array<{
        sqlFile?: {
          path: string;
          relativeToChangelogFile?: boolean;
        };
      }>;
    };
  }>;
};

async function listMigrationSqlFiles(): Promise<string[]> {
  const changelogDir = path.join(process.cwd(), "database", "changelog");
  const masterPath = path.join(changelogDir, "db.changelog-master.yaml");
  const masterRaw = await fs.readFile(masterPath, "utf8");
  const master = yaml.load(masterRaw) as LiquibaseMasterYaml;

  const includeFiles =
    master.databaseChangeLog
      ?.map((x) => x.include?.file)
      .filter((x): x is string => Boolean(x)) ?? [];

  const sqlFiles: string[] = [];
  for (const includeFile of includeFiles) {
    const includePath = path.join(changelogDir, includeFile);
    const includeRaw = await fs.readFile(includePath, "utf8");
    const include = yaml.load(includeRaw) as LiquibaseIncludedYaml;

    const sqlPath =
      include.databaseChangeLog?.[0]?.changeSet?.changes?.find((c) => c.sqlFile)
        ?.sqlFile?.path;
    if (!sqlPath) continue;

    // sqlFile path is relative to included YAML location in this repo.
    sqlFiles.push(path.join(changelogDir, sqlPath));
  }

  return sqlFiles;
}

async function ensureMigrationsTable(): Promise<void> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `);
}

async function withAdvisoryLock<T>(fn: () => Promise<T>): Promise<T> {
  // A stable per-app lock key. (32-bit signed integer is enough here.)
  const lockKey = 735_711_421;
  await pool.query("SELECT pg_advisory_lock($1);", [lockKey]);
  try {
    return await fn();
  } finally {
    await pool.query("SELECT pg_advisory_unlock($1);", [lockKey]);
  }
}

async function applySqlFile(sqlFilePath: string): Promise<void> {
  const id = path.basename(sqlFilePath);
  const already = await pool.query(
    "SELECT 1 FROM schema_migrations WHERE id = $1;",
    [id],
  );
  if (already.rowCount) return;

  const sql = await fs.readFile(sqlFilePath, "utf8");
  await pool.query("BEGIN");
  try {
    await pool.query(sql);
    await pool.query("INSERT INTO schema_migrations (id) VALUES ($1);", [id]);
    await pool.query("COMMIT");
  } catch (err) {
    await pool.query("ROLLBACK");
    throw err;
  }
}

export async function runMigrationsOnStartup(): Promise<void> {
  // Keep production safer by default; allow overriding if desired.
  const enabled =
    process.env.DB_MIGRATE_ON_STARTUP === "true" ||
    (process.env.DB_MIGRATE_ON_STARTUP !== "false" &&
      process.env.NODE_ENV !== "production");

  if (!enabled) return;

  await withAdvisoryLock(async () => {
    await ensureMigrationsTable();
    const sqlFiles = await listMigrationSqlFiles();
    for (const file of sqlFiles) {
      await applySqlFile(file);
    }
  });
}

