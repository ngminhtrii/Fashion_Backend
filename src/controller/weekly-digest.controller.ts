import { Request, Response } from "express";
import { asyncHandler } from "../common/utils/async-handler";
import { SuccessMessages } from "../common/constants/success-messages.vi";
import { ErrorMessages } from "../common/constants/error-messages.vi";
import { env } from "../config/env";
import { AppError } from "../exceptions/app-error";
import { respondSuccess } from "../common/utils/response";
import {
  cronSecretMatches,
  weeklyDigestService,
} from "../service/weekly-digest.service";

function unsubscribePage(ok: boolean) {
  const title = ok ? "Đã hủy đăng ký" : "Liên kết không hợp lệ";
  const body = ok
    ? "Bạn sẽ không còn nhận email sản phẩm mới mỗi tuần. Có thể bật lại trong hồ sơ cá nhân."
    : "Liên kết hủy đăng ký không hợp lệ hoặc đã hết hiệu lực.";
  return `<!DOCTYPE html>
<html lang="vi">
<head><meta charset="utf-8"><title>${title}</title></head>
<body style="font-family:Arial,sans-serif;padding:40px;color:#222;">
  <h1>${title}</h1>
  <p>${body}</p>
  <p><a href="${env.clientUrl}">Về cửa hàng</a></p>
</body>
</html>`;
}

export const sendWeeklyNewProducts = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    if (!env.cronSecret) {
      throw new AppError(ErrorMessages.CRON_NOT_CONFIGURED, 503);
    }
    const secret = req.header("x-cron-secret") ?? undefined;
    if (!cronSecretMatches(secret)) {
      throw new AppError(ErrorMessages.CRON_UNAUTHORIZED, 401);
    }

    const result = await weeklyDigestService.sendWeeklyNewProducts();
    respondSuccess(res, {
      data: result,
      message: SuccessMessages.WEEKLY_DIGEST_PROCESSED,
      statusCode: result.reason === "send_failed" ? 502 : 200,
    });
  },
);

export const unsubscribeWeeklyDigest = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const token = typeof req.query.token === "string" ? req.query.token : "";
    const ok = await weeklyDigestService.unsubscribe(token);
    res.status(ok ? 200 : 400).type("html").send(unsubscribePage(ok));
  },
);
