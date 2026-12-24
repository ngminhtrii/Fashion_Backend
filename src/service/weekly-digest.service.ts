import crypto from "node:crypto";
import path from "node:path";
import type { Attachment } from "nodemailer/lib/mailer";
import { env } from "../config/env";
import { sendEmail } from "../config/mail";
import { resolveLocalUploadFile } from "../common/utils/file-storage";
import { userRepository } from "../repository/user.repository";
import { weeklyDigestRepository } from "../repository/weekly-digest.repository";
import {
  WEEKLY_DIGEST_PRODUCT_LIMIT,
  WEEKLY_DIGEST_TIME_ZONE,
  resolveWeeklyDigestWindow,
  weeklyDigestWhenLabel,
  type WeeklyDigestWindow,
} from "./weekly-digest.window";

const SEND_GAP_MS = 400;

export type WeeklyDigestResult = {
  weekKey: string;
  periodStart: string;
  periodEnd: string;
  productCount: number;
  shownCount: number;
  recipientCount: number;
  sentCount: number;
  failedCount: number;
  skipped: boolean;
  reason: "already_sent" | "no_new_products" | "no_subscribers" | "sent" | "send_failed";
};

type ShownProduct = {
  name: string;
  slug: string;
  imageSrc: string | null;
  price: number | null;
};

function prepareShownProducts(
  rows: { name: string; slug: string; imageUrl: string | null; price: string | null }[],
): { products: ShownProduct[]; attachments: Attachment[] } {
  const attachments: Attachment[] = [];
  const products = rows.map((row, index) => {
    const localPath = env.localUploadsServingEnabled
      ? resolveLocalUploadFile(row.imageUrl)
      : null;
    let imageSrc = row.imageUrl;
    if (localPath) {
      const cid = `product-${index}`;
      imageSrc = `cid:${cid}`;
      attachments.push({
        filename: path.basename(localPath),
        path: localPath,
        cid,
      });
    } else if (row.imageUrl && /\/uploads\//i.test(row.imageUrl)) {
      imageSrc = null;
    }
    return {
      name: row.name,
      slug: row.slug,
      imageSrc,
      price: row.price == null ? null : Number(row.price),
    };
  });
  return { products, attachments };
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function createUnsubscribeToken(userId: string): string {
  const signature = crypto
    .createHmac("sha256", env.cronSecret)
    .update(userId)
    .digest("base64url");
  return `${userId}.${signature}`;
}

export function readUnsubscribeToken(token: string): string | null {
  if (!env.cronSecret) return null;
  const dot = token.lastIndexOf(".");
  if (dot <= 0) return null;
  const userId = token.slice(0, dot);
  const signature = token.slice(dot + 1);
  const expected = crypto
    .createHmac("sha256", env.cronSecret)
    .update(userId)
    .digest("base64url");
  const actualBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (actualBuffer.length !== expectedBuffer.length) return null;
  if (!crypto.timingSafeEqual(actualBuffer, expectedBuffer)) return null;
  return userId;
}

export function cronSecretMatches(provided: string | undefined): boolean {
  if (!env.cronSecret || !provided) return false;
  const actual = Buffer.from(provided);
  const expected = Buffer.from(env.cronSecret);
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

function formatVnd(price: number) {
  return `${Math.round(price).toLocaleString("vi-VN")}₫`;
}

function formatVnDateTime(date: Date) {
  return new Intl.DateTimeFormat("vi-VN", {
    timeZone: WEEKLY_DIGEST_TIME_ZONE,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);
}

function productCards(products: ShownProduct[]) {
  return products
    .map((product) => {
      const href = `${env.clientUrl.replace(/\/$/, "")}/product/${encodeURIComponent(product.slug)}`;
      const image = product.imageSrc
        ? `<img src="${escapeHtml(product.imageSrc)}" alt="${escapeHtml(product.name)}" width="160" style="display:block;width:160px;height:200px;object-fit:cover;border-radius:8px;background:#f3f3f3;" />`
        : `<div style="width:160px;height:200px;border-radius:8px;background:#f3f3f3;"></div>`;
      const price =
        product.price == null ? "Đang cập nhật giá" : formatVnd(product.price);
      return `
        <td style="vertical-align:top;padding:8px;width:50%;">
          <a href="${escapeHtml(href)}" style="text-decoration:none;color:#222;">
            ${image}
            <div style="margin-top:8px;font-size:14px;font-weight:600;line-height:1.4;">${escapeHtml(product.name)}</div>
            <div style="margin-top:4px;font-size:13px;color:#e91e63;">${escapeHtml(price)}</div>
          </a>
        </td>`;
    })
    .reduce<string[]>((rows, card, index) => {
      if (index % 2 === 0) rows.push("<tr>");
      rows[rows.length - 1] += card;
      if (index % 2 === 1 || index === products.length - 1) {
        if (index % 2 === 0) rows[rows.length - 1] += `<td style="width:50%;"></td>`;
        rows[rows.length - 1] += "</tr>";
      }
      return rows;
    }, [])
    .join("");
}

function buildDigestHtml(input: {
  name: string;
  productCount: number;
  products: ShownProduct[];
  window: WeeklyDigestWindow;
  unsubscribeUrl: string;
}) {
  const shopUrl = `${env.clientUrl.replace(/\/$/, "")}/products`;
  const extra =
    input.productCount > input.products.length
      ? `<p style="font-size:14px;color:#555;">Và ${input.productCount - input.products.length} sản phẩm khác trong tuần này.</p>`
      : "";

  return `
    <!DOCTYPE html>
    <html>
    <head><meta charset="utf-8"></head>
    <body style="margin:0;padding:24px;background:#f6f6f6;font-family:Arial,sans-serif;color:#222;">
      <div style="max-width:640px;margin:0 auto;background:#fff;border-radius:12px;padding:32px;">
        <p style="margin:0 0 8px;font-size:13px;letter-spacing:1px;color:#888;">FASHION STORE</p>
        <h1 style="margin:0 0 12px;font-size:22px;">Hàng mới trong tuần</h1>
        <p style="margin:0 0 8px;font-size:15px;line-height:1.5;">Chào ${escapeHtml(input.name)},</p>
        <p style="margin:0 0 20px;font-size:15px;line-height:1.6;">
          Từ ${escapeHtml(formatVnDateTime(input.window.from))} đến ${escapeHtml(formatVnDateTime(input.window.to))},
          shop ra mắt <strong>${input.productCount}</strong> sản phẩm mới.
        </p>
        <table role="presentation" cellpadding="0" cellspacing="0" width="100%">${productCards(input.products)}</table>
        ${extra}
        <p style="margin:24px 0;">
          <a href="${escapeHtml(shopUrl)}" style="display:inline-block;background:#111;color:#fff;text-decoration:none;padding:12px 18px;border-radius:8px;font-size:14px;">Xem hàng mới</a>
        </p>
        <p style="margin:24px 0 0;font-size:12px;color:#888;line-height:1.5;">
          Bạn nhận email này vì đã bật thông báo sản phẩm mới. Mỗi tuần gửi một lần, vào ${escapeHtml(weeklyDigestWhenLabel())}.
          <a href="${escapeHtml(input.unsubscribeUrl)}" style="color:#666;">Hủy đăng ký</a>
        </p>
      </div>
    </body>
    </html>`;
}

function emptyResult(
  window: WeeklyDigestWindow,
  reason: WeeklyDigestResult["reason"],
  extra?: Partial<WeeklyDigestResult>,
): WeeklyDigestResult {
  return {
    weekKey: window.weekKey,
    periodStart: window.from.toISOString(),
    periodEnd: window.to.toISOString(),
    productCount: 0,
    shownCount: 0,
    recipientCount: 0,
    sentCount: 0,
    failedCount: 0,
    skipped: reason !== "sent",
    reason,
    ...extra,
  };
}

export const weeklyDigestService = {
  async sendWeeklyNewProducts(now = new Date()): Promise<WeeklyDigestResult> {
    const window = resolveWeeklyDigestWindow(now);
    const existing = await weeklyDigestRepository.findDigest(window.weekKey);
    if (existing) return emptyResult(window, "already_sent");

    const productCount = await weeklyDigestRepository.countNewProducts(window.from, window.to);
    if (productCount === 0) {
      const claim = await weeklyDigestRepository.claimWeek({
        weekKey: window.weekKey,
        periodStart: window.from,
        periodEnd: window.to,
        productCount: 0,
        recipientCount: 0,
      });
      if (claim === "exists") return emptyResult(window, "already_sent");
      return emptyResult(window, "no_new_products");
    }

    const [rows, recipients] = await Promise.all([
      weeklyDigestRepository.listNewProducts(
        window.from,
        window.to,
        WEEKLY_DIGEST_PRODUCT_LIMIT,
      ),
      weeklyDigestRepository.listRecipients(),
    ]);

    const claim = await weeklyDigestRepository.claimWeek({
      weekKey: window.weekKey,
      periodStart: window.from,
      periodEnd: window.to,
      productCount,
      recipientCount: recipients.length,
    });
    if (claim === "exists") return emptyResult(window, "already_sent");

    if (recipients.length === 0) {
      return emptyResult(window, "no_subscribers", { productCount, skipped: true });
    }

    const { products, attachments } = prepareShownProducts(rows);

    let sentCount = 0;
    let failedCount = 0;
    for (const recipient of recipients) {
      const token = createUnsubscribeToken(recipient.id);
      const unsubscribeUrl = `${env.apiPublicUrl.replace(/\/$/, "")}/api/v1/jobs/weekly-new-products/unsubscribe?token=${encodeURIComponent(token)}`;
      try {
        await sendEmail({
          to: recipient.email,
          subject: `Tuần này shop có ${productCount} sản phẩm mới`,
          html: buildDigestHtml({
            name: recipient.name,
            productCount,
            products,
            window,
            unsubscribeUrl,
          }),
          attachments,
        });
        sentCount += 1;
      } catch (error) {
        failedCount += 1;
        console.error(`Weekly digest failed for ${recipient.email}:`, error);
      }
      await delay(SEND_GAP_MS);
    }

    if (sentCount === 0) {
      await weeklyDigestRepository.releaseWeek(window.weekKey);
      return emptyResult(window, "send_failed", {
        productCount,
        shownCount: products.length,
        recipientCount: recipients.length,
        failedCount,
        skipped: true,
      });
    }

    return {
      weekKey: window.weekKey,
      periodStart: window.from.toISOString(),
      periodEnd: window.to.toISOString(),
      productCount,
      shownCount: products.length,
      recipientCount: recipients.length,
      sentCount,
      failedCount,
      skipped: false,
      reason: "sent",
    };
  },

  async unsubscribe(token: string): Promise<boolean> {
    const userId = readUnsubscribeToken(token);
    if (!userId) return false;
    const updated = await userRepository.updateProfile(userId, {
      notifyNewProducts: false,
    });
    return Boolean(updated);
  },
};
