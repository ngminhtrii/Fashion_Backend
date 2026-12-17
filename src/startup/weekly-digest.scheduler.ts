import http from "node:http";
import cron from "node-cron";
import { env } from "../config/env";
import { WEEKLY_DIGEST_CRON, WEEKLY_DIGEST_TIME_ZONE } from "../service/weekly-digest.window";

function callWeeklyDigestApi(): Promise<number | null> {
  return new Promise((resolve) => {
    const request = http.request(
      {
        hostname: "127.0.0.1",
        port: env.port,
        path: "/api/v1/jobs/weekly-new-products",
        method: "POST",
        headers: {
          "x-cron-secret": env.cronSecret,
        },
      },
      (response) => {
        const chunks: Buffer[] = [];
        response.on("data", (chunk: Buffer) => chunks.push(chunk));
        response.on("end", () => {
          const body = Buffer.concat(chunks).toString("utf8");
          console.log(
            `Weekly new-product digest API ${response.statusCode}: ${body}`,
          );
          resolve(response.statusCode ?? null);
        });
      },
    );
    request.on("error", (error) => {
      console.error("Weekly new-product digest API call failed:", error);
      resolve(null);
    });
    request.end();
  });
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Gọi API gửi mail theo WEEKLY_DIGEST_WEEKDAY, HOUR và MINUTE trong .env. */
export function startWeeklyDigestSchedule(): void {
  if (!env.cronSecret) {
    console.warn("Weekly digest schedule skipped: CRON_SECRET is empty");
    return;
  }

  cron.schedule(
    WEEKLY_DIGEST_CRON,
    () => {
      void (async () => {
        for (let attempt = 1; attempt <= 3; attempt += 1) {
          const status = await callWeeklyDigestApi();
          if (status !== null && status < 500) return;
          if (attempt < 3) await delay(30_000);
        }
      })();
    },
    { timezone: WEEKLY_DIGEST_TIME_ZONE },
  );

  console.log(
    `Weekly new-product digest scheduled: ${WEEKLY_DIGEST_CRON} ${WEEKLY_DIGEST_TIME_ZONE}`,
  );
}
