import "reflect-metadata";
import "dotenv/config";

import app from "./app";
import { env } from "./config/env";
import { initUploadDirectories } from "./common/utils/file-storage";
import { ensureBootstrapAdmin } from "./startup/ensure-admin";
import { runMigrationsOnStartup } from "./startup/migrations";
import { startWeeklyDigestSchedule } from "./startup/weekly-digest.scheduler";

initUploadDirectories();

(async () => {
  await runMigrationsOnStartup();
  await ensureBootstrapAdmin();

  app.listen(env.port, () => {
    console.log(`Fashion API listening on ${env.port} (${env.nodeEnv})`);
    startWeeklyDigestSchedule();
  });
})().catch((err) => {
  // eslint-disable-next-line no-console
  console.error("Fatal startup error:", err);
  process.exit(1);
});
