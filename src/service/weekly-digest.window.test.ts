import { describe, expect, it } from "vitest";
import {
  resolveWeeklyDigestWindow,
  weeklyDigestCron,
  weeklyDigestWhenLabel,
  type WeeklyDigestSchedule,
} from "./weekly-digest.window";

const sundayNine: WeeklyDigestSchedule = {
  timeZone: "Asia/Ho_Chi_Minh",
  weekday: 0,
  hour: 9,
  minute: 0,
};

const mondayHalfPastEight: WeeklyDigestSchedule = {
  timeZone: "Asia/Ho_Chi_Minh",
  weekday: 1,
  hour: 8,
  minute: 30,
};

describe("resolveWeeklyDigestWindow", () => {
  it("uses this Sunday 09:00 VN when that moment has arrived", () => {
    const now = new Date("2026-12-13T02:00:00.000Z");
    const window = resolveWeeklyDigestWindow(now, sundayNine);

    expect(window.weekKey).toBe("2026-12-13");
    expect(window.to.toISOString()).toBe("2026-12-13T02:00:00.000Z");
    expect(window.from.toISOString()).toBe("2026-12-06T02:00:00.000Z");
  });

  it("stays on the previous Sunday before 09:00 VN", () => {
    const now = new Date("2026-12-13T01:59:00.000Z");
    const window = resolveWeeklyDigestWindow(now, sundayNine);

    expect(window.weekKey).toBe("2026-12-06");
    expect(window.to.toISOString()).toBe("2026-12-06T02:00:00.000Z");
  });

  it("uses the previous Sunday on a weekday", () => {
    const now = new Date("2026-12-11T02:00:00.000Z");
    const window = resolveWeeklyDigestWindow(now, sundayNine);

    expect(window.weekKey).toBe("2026-12-06");
    expect(window.from.toISOString()).toBe("2026-11-29T02:00:00.000Z");
    expect(window.to.toISOString()).toBe("2026-12-06T02:00:00.000Z");
  });

  it("uses Monday 08:30 when that schedule is configured", () => {
    const now = new Date("2026-12-14T01:30:00.000Z");
    const window = resolveWeeklyDigestWindow(now, mondayHalfPastEight);

    expect(weeklyDigestCron(mondayHalfPastEight)).toBe("30 8 * * 1");
    expect(weeklyDigestWhenLabel(mondayHalfPastEight)).toBe("thứ Hai lúc 8:30");
    expect(window.weekKey).toBe("2026-12-14");
    expect(window.to.toISOString()).toBe("2026-12-14T01:30:00.000Z");
    expect(window.from.toISOString()).toBe("2026-12-07T01:30:00.000Z");
  });

  it("keeps the previous Monday before 08:30", () => {
    const now = new Date("2026-12-14T01:29:00.000Z");
    const window = resolveWeeklyDigestWindow(now, mondayHalfPastEight);

    expect(window.weekKey).toBe("2026-12-07");
    expect(window.to.toISOString()).toBe("2026-12-07T01:30:00.000Z");
  });
});
