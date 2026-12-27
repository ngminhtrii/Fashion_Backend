import { config } from "dotenv";

config();

process.env.NODE_ENV ??= "test";
process.env.RATE_LIMIT_ENABLED ??= "false";
process.env.DATABASE_URL ??=
  "postgresql://postgres:postgres@127.0.0.1:5432/fashion_db";
process.env.JWT_ACCESS_SECRET ??=
  "vitest-jwt-access-secret-minimum-32-chars";
process.env.JWT_REFRESH_SECRET ??=
  "vitest-jwt-refresh-secret-minimum-32-chars";
process.env.CLIENT_URL ??= "http://localhost:5173";
process.env.RUN_DB_INTEGRATION_TESTS ??= "false";