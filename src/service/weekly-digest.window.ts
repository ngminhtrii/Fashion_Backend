/**
 * Lịch gửi bản tin đọc từ biến môi trường, không hard-code ngày giờ.
 * WEEKLY_DIGEST_WEEKDAY: 0 Chủ nhật, 1 thứ Hai, ... 6 thứ Bảy
 * WEEKLY_DIGEST_HOUR: 0–23
 * WEEKLY_DIGEST_MINUTE: 0–59
 * WEEKLY_DIGEST_TIME_ZONE: mặc định Asia/Ho_Chi_Minh
 */
const WEEKDAY_LABELS = [
  "Chủ nhật",
  "thứ Hai",
  "thứ Ba",
  "thứ Tư",
  "thứ Năm",
  "thứ Sáu",
  "thứ Bảy",
] as const;

const DAY_MS = 24 * 60 * 60 * 1000;
const DEFAULT_TIME_ZONE = "Asia/Ho_Chi_Minh";

export const WEEKLY_DIGEST_PRODUCT_LIMIT = 8;

export type WeeklyDigestSchedule = {
  timeZone: string;
  weekday: number;
  hour: number;
  minute: number;
};

export type WeeklyDigestWindow = {
  weekKey: string;
  from: Date;
  to: Date;
};

const WEEKDAY_INDEX: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

function readBoundedInt(
  name: string,
  raw: string | undefined,
  fallback: number,
  min: number,
  max: number,
): number {
  if (raw == null || raw.trim() === "") return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < min || value > max) {
    console.warn(`${name}="${raw}" không hợp lệ, dùng ${fallback}`);
    return fallback;
  }
  return value;
}

function readTimeZone(raw: string | undefined): string {
  const timeZone = raw?.trim() || DEFAULT_TIME_ZONE;
  try {
    Intl.DateTimeFormat("en-US", { timeZone });
    return timeZone;
  } catch {
    console.warn(
      `WEEKLY_DIGEST_TIME_ZONE="${timeZone}" không hợp lệ, dùng ${DEFAULT_TIME_ZONE}`,
    );
    return DEFAULT_TIME_ZONE;
  }
}

export function loadWeeklyDigestSchedule(
  source: NodeJS.ProcessEnv = process.env,
): WeeklyDigestSchedule {
  return {
    timeZone: readTimeZone(source.WEEKLY_DIGEST_TIME_ZONE),
    weekday: readBoundedInt("WEEKLY_DIGEST_WEEKDAY", source.WEEKLY_DIGEST_WEEKDAY, 0, 0, 6),
    hour: readBoundedInt("WEEKLY_DIGEST_HOUR", source.WEEKLY_DIGEST_HOUR, 9, 0, 23),
    minute: readBoundedInt("WEEKLY_DIGEST_MINUTE", source.WEEKLY_DIGEST_MINUTE, 0, 0, 59),
  };
}

export const weeklyDigestSchedule = loadWeeklyDigestSchedule();

export function weeklyDigestCron(schedule: WeeklyDigestSchedule = weeklyDigestSchedule): string {
  return `${schedule.minute} ${schedule.hour} * * ${schedule.weekday}`;
}

export const WEEKLY_DIGEST_CRON = weeklyDigestCron();
export const WEEKLY_DIGEST_TIME_ZONE = weeklyDigestSchedule.timeZone;

export function weeklyDigestWhenLabel(
  schedule: WeeklyDigestSchedule = weeklyDigestSchedule,
): string {
  const minute = String(schedule.minute).padStart(2, "0");
  return `${WEEKDAY_LABELS[schedule.weekday]} lúc ${schedule.hour}:${minute}`;
}

type ZonedParts = {
  year: number;
  month: number;
  day: number;
  weekday: number;
  hour: number;
  minute: number;
};

function readZonedParts(date: Date, timeZone: string): ZonedParts {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);

  const read = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";

  return {
    year: Number(read("year")),
    month: Number(read("month")),
    day: Number(read("day")),
    weekday: WEEKDAY_INDEX[read("weekday")] ?? 0,
    hour: Number(read("hour")),
    minute: Number(read("minute")),
  };
}

function zonedLocalToUtc(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  timeZone: string,
): Date {
  const utcGuess = Date.UTC(year, month - 1, day, hour, minute, 0, 0);
  const zoned = readZonedParts(new Date(utcGuess), timeZone);
  const zonedAsUtc = Date.UTC(
    zoned.year,
    zoned.month - 1,
    zoned.day,
    zoned.hour,
    zoned.minute,
    0,
    0,
  );
  return new Date(utcGuess - (zonedAsUtc - utcGuess));
}

function formatWeekKey(anchor: Date, timeZone: string): string {
  const parts = readZonedParts(anchor, timeZone);
  const month = String(parts.month).padStart(2, "0");
  const day = String(parts.day).padStart(2, "0");
  return `${parts.year}-${month}-${day}`;
}

/**
 * Mốc gửi gần nhất đã tới theo lịch cấu hình, không vượt quá `now`.
 * Cửa sổ sản phẩm là 7 ngày tính tới mốc đó.
 */
export function resolveWeeklyDigestWindow(
  now: Date,
  schedule: WeeklyDigestSchedule = weeklyDigestSchedule,
): WeeklyDigestWindow {
  const parts = readZonedParts(now, schedule.timeZone);
  const todayAtSend = zonedLocalToUtc(
    parts.year,
    parts.month,
    parts.day,
    schedule.hour,
    schedule.minute,
    schedule.timeZone,
  );

  let daysBack = (parts.weekday - schedule.weekday + 7) % 7;
  if (daysBack === 0 && now.getTime() < todayAtSend.getTime()) {
    daysBack = 7;
  }

  const to = new Date(todayAtSend.getTime() - daysBack * DAY_MS);
  const from = new Date(to.getTime() - 7 * DAY_MS);

  return {
    weekKey: formatWeekKey(to, schedule.timeZone),
    from,
    to,
  };
}
