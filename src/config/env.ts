import path from 'path';

function parseRateLimitEnabled(): boolean {
  const raw = process.env.RATE_LIMIT_ENABLED?.trim().toLowerCase();
  if (raw === 'false' || raw === '0' || raw === 'no') return false;
  if (raw === 'true' || raw === '1' || raw === 'yes') return true;
  return process.env.NODE_ENV === 'production';
}

const port = Number(process.env.PORT) || 5005;

export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port,
  clientUrl: process.env.CLIENT_URL ?? 'http://localhost:5173',
  apiPublicUrl:
    process.env.API_PUBLIC_URL?.trim() || `http://localhost:${port}`,
  uploadDir:
    process.env.UPLOAD_DIR?.trim() ||
    path.join(process.cwd(), 'uploads'),
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME?.trim() || '',
    apiKey: process.env.CLOUDINARY_API_KEY?.trim() || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET?.trim() || '',
  },
  localUploadsServingEnabled: ['true', '1', 'yes'].includes(
    process.env.LOCAL_UPLOADS_SERVING_ENABLED?.trim().toLowerCase() ?? '',
  ),
  isProduction: process.env.NODE_ENV === 'production',
  rateLimitEnabled: parseRateLimitEnabled(),
  geminiApiKey: process.env.GEMINI_API_KEY?.trim() ?? '',
  geminiModel: process.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash',
  geminiModelFallback:
    process.env.GEMINI_MODEL_FALLBACK?.trim() || 'gemini-2.0-flash-lite',
  aiEnabled: process.env.AI_ENABLED !== 'false',
  /** Tài khoản quản trị tạo lúc khởi động. Để trống email hoặc mật khẩu thì bỏ qua. */
  adminName: process.env.ADMIN_NAME?.trim() || 'Quản trị viên',
  adminEmail: process.env.ADMIN_EMAIL?.trim() || '',
  adminPassword: process.env.ADMIN_PASSWORD ?? '',
  /** Khóa để scheduler (hoặc cron ngoài) gọi API gửi bản tin hàng tuần. */
  cronSecret: process.env.CRON_SECRET?.trim() || '',
} as const;
