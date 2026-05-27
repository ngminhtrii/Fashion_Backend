import "reflect-metadata";
import "dotenv/config";

import app from "./app";
import { env } from "./config/env";
import { initUploadDirectories } from "./common/utils/file-storage";
import { runMigrationsOnStartup } from "./startup/migrations";

initUploadDirectories();

(async () => {
  await runMigrationsOnStartup();

  app.listen(env.port, () => {
    console.log(`Fashion API listening on ${env.port} (${env.nodeEnv})`);
  });
})().catch((err) => {
  // eslint-disable-next-line no-console
  console.error("Fatal startup error:", err);
  process.exit(1);
});
