import "dotenv/config";

import { pool } from "../config/database";
import { runMigrationsOnStartup } from "../startup/migrations";

async function main(): Promise<void> {
  process.env.DB_MIGRATE_ON_STARTUP = "true";
  await runMigrationsOnStartup();
  await pool.end();
}

main().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});