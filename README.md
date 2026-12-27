# Fashion_Backend — FashionStore API

API REST cho đồ án **Website cửa hàng thời trang nam** (Express, TypeScript, PostgreSQL).

## Yêu cầu

- Node.js **20+**
- PostgreSQL **14+** (local hoặc Docker)

## Cài đặt nhanh

```bash
npm ci
cp .env.example
# Chỉnh DATABASE_URL, JWT_*, VNPAY_*, email, Cloudinary…
npm run migrate
npm run dev
```

Mặc định API lắng nghe cổng **5005** (xem `PORT` trong `.env`).

## Biến môi trường

Mẫu đầy đủ: [`.env.example`](.env.example).

| Nhóm | Biến quan trọng |
|------|-----------------|
| DB | `DATABASE_URL` |
| JWT | `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` |
| CORS | `CLIENT_URL` |
| Thanh toán | `VNPAY_*` |
| AI (tuỳ chọn) | `GEMINI_API_KEY`, `AI_ENABLED` |

## Scripts

| Lệnh | Mô tả |
|------|--------|
| `npm run dev` | Chạy API với hot-reload |
| `npm run build` | Biên dịch TypeScript → `dist/` |
| `npm start` | Chạy bản build |
| `npm test` | Vitest (unit + HTTP API) |
| `npm run test:coverage` | Test kèm báo cáo coverage |
| `npm run migrate` | Áp dụng migration SQL (Liquibase changelog) |

## Kiểm tra sức khoẻ

```bash
curl http://localhost:5005/health
```

## CI

Pipeline GitHub Actions (`.github/workflows/ci.yml`): `npm ci` → `build` → `migrate` (PostgreSQL service) → `test:coverage`.

Biến `RUN_DB_INTEGRATION_TESTS=true` bật thêm test đăng nhập sai tài khoản (401).

## Docker (PostgreSQL local)

```bash
docker compose up -d postgres
```

## Tài liệu kỹ thuật

- [docs/DATA_ACCESS.md](docs/DATA_ACCESS.md) — lớp repository / MyBatis XML
- [docs/TESTING.md](docs/TESTING.md) — tầng kiểm thử và lệnh test