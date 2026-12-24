import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";

import routes from "./routes/index";
import {
  errorMiddleware,
  notFoundMiddleware,
} from "./middleware/error.middleware";
import { env } from "./config/env";
import { getUploadRoot } from "./common/utils/file-storage";

const app = express();
app.set("trust proxy", 1);
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  }),
);
if (env.localUploadsServingEnabled) {
  app.use("/uploads", express.static(getUploadRoot()));
}
app.use(
  cors({
    origin: env.clientUrl,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const shouldSkipRateLimit = (path?: string) =>
  !env.rateLimitEnabled || path === "/health";

/**
 * Rate limiter
 * @param path - path of the request
 * @returns boolean
 */
const limiter = rateLimit({
  windowMs: RATE_LIMIT_WINDOW_MS,
  max: 1000,
  message: {
    success: false,
    message: "Quá nhiều yêu cầu, vui lòng thử lại sau",
  },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => shouldSkipRateLimit(req.path),
});

/**
 * Rate limiter for authentication
 * @returns rate limiter
 */
const authLimiter = rateLimit({
  windowMs: RATE_LIMIT_WINDOW_MS,
  max: 80,
  message: {
    success: false,
    message: "Quá nhiều yêu cầu đăng nhập, vui lòng thử lại sau",
  },
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => !env.rateLimitEnabled,
});

/**
 * Rate limiter for AI
 * @returns rate limiter
 */
const aiLimiter = rateLimit({
  windowMs: RATE_LIMIT_WINDOW_MS,
  max: 150,
  message: {
    success: false,
    message: "Quá nhiều yêu cầu AI, vui lòng thử lại sau",
  },
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => !env.rateLimitEnabled,
});

app.use(limiter);
app.use(morgan(env.isProduction ? "combined" : "dev"));
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));
app.use(cookieParser());

app.get("/health", (_req, res) => {
  res.json({
    success: true,
    message: "Fashion API is running",
    timestamp: new Date().toISOString(),
  });
});

app.use("/api/v1/auth", authLimiter);
app.use("/api/v1/ai", aiLimiter);
app.use("/api/v1/blog/admin", aiLimiter);
app.use("/api/v1", routes);

app.use(notFoundMiddleware);
app.use(errorMiddleware);

export default app;
