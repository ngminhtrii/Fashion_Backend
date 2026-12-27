# Quy ước Lập trình Backend FashionStore

Tài liệu mô tả quy ước lập trình đang áp dụng (hoặc nên áp dụng) trong **Fashion_Backend** — API REST Express, TypeScript, PostgreSQL. Nội dung tham chiếu trực tiếp cấu trúc thư mục, mã nguồn và `package.json` hiện có.

Để phân biệt mức độ bắt buộc:

- **Quy ước hiện tại:** đã xuất hiện trong mã nguồn hoặc cấu hình dự án.
- **Quy ước khuyến nghị:** nên áp dụng cho mã phát triển mới để giữ tính nhất quán.

---

## 1. Công nghệ và công cụ

### 1.1 Công nghệ hiện đang sử dụng

- **Runtime:** Node.js **20+** (khuyến nghị), **TypeScript 5.7**, biên dịch **CommonJS** (`module: commonjs`, output `dist/`).
- **Framework HTTP:** Express 4 — entry `src/server.ts`, ứng dụng cấu hình trong `src/app.ts`.
- **Cơ sở dữ liệu:** PostgreSQL qua driver `pg`; pool trong `src/config/database.ts`.
- **Truy cập SQL:** **MyBatis XML** (`mybatis-mapper`) — file mapper tại `database/mapper/**/*.xml`; khởi tạo trong `src/config/sql-mapper.ts` (`selectOne`, `selectList`, transaction qua `PoolClient`).
- **Validation:** **Zod** — schema trong `src/dto/**/**.schemas.ts` và middleware `validate.middleware.ts` / `middleware/validate/*.validate.ts`.
- **Xác thực:** JWT access + refresh (cookie HTTP-only, `jsonwebtoken`, `bcryptjs`), middleware `authenticate`, phân quyền `requireAdmin` / shipper trong `role.middleware.ts`.
- **Bảo mật & vận hành:** `helmet`, `cors` (`CLIENT_URL`), `express-rate-limit`, `morgan`, `cookie-parser`.
- **Tích hợp:** Cloudinary, Nodemailer, VNPay (`src/modules/payment`), Google Generative AI (`src/service/ai`), `node-cron` (weekly digest).
- **Migration:** Liquibase changelog `database/changelog/` — chạy `npm run migrate`.
- **Kiểm thử:** **Vitest** + **Supertest** (`src/**/*.test.ts`, `app.http.test.ts`).

Dự án **không** dùng MongoDB; **không** cấu hình ESLint trong `package.json` (xác minh chủ yếu qua `tsc` và `vitest`).

---

## 2. Quy tắc đặt tên

### 2.1 Quy tắc hiện đang áp dụng

| Đối tượng | Quy ước | Ví dụ |
| --- | --- | --- |
| File route | `<miền>.routes.ts` | `brand.routes.ts`, `order.routes.ts` |
| File controller | `<miền>.controller.ts` | `order.controller.ts` |
| File service | `<miền>.service.ts` hoặc thư mục `service/<miền>/` | `brand.service.ts`, `product/product.service.ts` |
| Repository | `<miền>.repository.ts` | `order.repository.ts` |
| Export repository | object singleton `camelCase` | `export const brandRepository = { ... }` |
| Mapper XML namespace | trùng tên file | `BrandMapper` ↔ `BrandMapper.xml` |
| DTO Zod | `*.schemas.ts` | `auth.schemas.ts`, `order.schemas.ts` |
| Hằng số domain | `UPPER_SNAKE` trong `common/constants/` | `ORDER_STATUS`, `DEFAULT_SHIPPING_FEE` |
| Hàm / biến | `camelCase` | `calcShippingFee`, `createOrder` |
| Type / interface entity | `PascalCase` | `BrandRecord`, `JwtPayload` |
| Cột DB (SQL/XML) | `snake_case` | `user_id`, `is_verified` |
| Entity / field TS | `camelCase` sau map | `userId`, `isVerified` |

---

## 3. Quy tắc tổ chức thư mục

### 3.1 Cấu trúc hiện tại

```text
Fashion_Backend/
├── database/
│   ├── changelog/          # Liquibase — migration SQL
│   └── mapper/             # MyBatis XML theo miền (brand/, order/, auth/, …)
├── src/
│   ├── app.ts              # Express app, middleware toàn cục, mount /api/v1
│   ├── server.ts           # Listen + startup (migration, scheduler, ensure-admin)
│   ├── config/             # env, database, sql-mapper, mail, upload, gemini
│   ├── routes/             # Router Express; ghép validate + controller
│   ├── controller/         # HTTP: parse query/params, gọi service, trả response
│   ├── service/            # Nghiệp vụ, transaction, gọi repository
│   ├── repository/           # Gọi selectOne/selectList + tham số XML
│   ├── domain/             # Quy tắc thuần (vd. order-status-transitions)
│   ├── dto/                # Zod schema, request/param/response (theo miền)
│   ├── mapper/             # DbRow ↔ entity/DTO (vd. brand.mapper.ts)
│   ├── middleware/         # auth, role, error, validate/*
│   ├── modules/            # Module tách biệt (payment)
│   ├── common/
│   │   ├── constants/      # order-status, messages VI, product…
│   │   └── utils/          # response, pagination, jwt, slug, async-handler
│   ├── exceptions/         # AppError
│   ├── types/              # entities, blog.types, …
│   ├── startup/            # migrations, ensure-admin, cron
│   └── scripts/            # run-migrations.ts
└── docs/                   # DATA_ACCESS.md, TESTING.md
```

**Luồng xử lý chuẩn (một request):**

`routes` → (middleware: `authenticate`, `validate*`) → `controller` → `service` → `repository` → SQL XML → `mapper` (nếu cần) → `respondSuccess` / `paginatedResponse`.

Ví dụ miền **Brand**

```text
database/mapper/brand/BrandMapper.xml
src/repository/brand.repository.ts
src/mapper/brand.mapper.ts
src/dto/brand/request|param|response/
src/service/brand.service.ts
src/controller/brand.controller.ts
src/routes/brand.routes.ts
```

Một số miền lớn tách service con: `service/product/`, `service/blog/`, `service/product-set/`.

---

## 4. Quy tắc TypeScript

### 4.1 Cấu hình hiện đang áp dụng

`tsconfig.json`:

- `strict: true`
- `target` / `lib`: ES2020
- `rootDir`: `./src`, `outDir`: `./dist`
- `experimentalDecorators` / `emitDecoratorMetadata` (phục vụ một số DTO `class-validator` nếu dùng)

Kiểu dữ liệu:

- Entity và bản ghi DB: `types/entities/`, `BrandRecord`, v.v.
- Request API: `dto/**/request/`; bind SQL: `dto/**/param/`; JSON trả về: `dto/**/response/` hoặc mapper.
- `import type { ... }` khi chỉ dùng ở compile-time.

---

## 5. Quy tắc API HTTP

### 5.1 Quy ước hiện tại

- **Prefix:** `/api/v1` (mount trong `app.ts`).
- **JSON:** `success`, `message`, `data`; lỗi validation: `errors: [{ field, message }]`.
- **Phân trang:** helper `getPaginationParams`, `paginatedResponse`, `buildPagination`.
- **Lỗi nghiệp vụ:** `throw new AppError(message, statusCode)` — xử lý tại `error.middleware.ts`.
- **Thông báo:** chuỗi tiếng Việt tập trung `success-messages.vi.ts`, `error-messages.vi.ts`.
- **Health:** `GET /health` (ngoài prefix versioning).

Route bảo vệ: `authenticate`, `requireAdmin` (hoặc kiểm tra role shipper trong service/controller).

```ts
router.post(
  "/",
  authenticate,
  requireAdmin,
  validateCreateBrand,
  createBrand,
);
```

---

## 6. Validation, lỗi và dữ liệu

### 6.1 Quy ước hiện tại

- **Zod** là lớp validate chính cho body/query (auth, order, cart, coupon, blog AI output, …).
- `validateBody(schema)` gán lại `req.body` đã parse.
- `ZodError` → 400 thống nhất trong `validate.middleware` / `error.middleware`.
- Schema auth: `src/dto/auth/auth.schemas.ts` (mật khẩu ≥ 8 ký tự, OTP 6 số, …).

---

## 7. Quy tắc định dạng mã nguồn

### 7.1 Quy ước hiện tại

- Indent **2 spaces** (phổ biến trong repo).
- Chuỗi: cả `"` và `'` còn tồn tại giữa các file — **giữ style file đang sửa**, tránh format cả repo.
- Import: thư việc ngoài → nội bộ (`../service`, `../dto`) → `type` imports.
- Comment JSDoc ngắn trên controller export public và hàm service phức tạp (đã có trong brand, order)..

---

## 8. Công cụ kiểm tra và xác minh

### 8.1 Công cụ hiện có

```bash
npm run build          # tsc — kiểm tra type strict
npm test               # Vitest unit + API smoke
npm run test:coverage  # Báo cáo coverage
npm run migrate        # DB schema (local / CI)
npm run dev            # ts-node-dev
```

CI (`.github/workflows/ci.yml`): `npm ci` → `build` → `migrate` (PostgreSQL service) → `test:coverage` với `RUN_DB_INTEGRATION_TESTS=true` khi cần.

Không có script `lint` — **bắt buộc** `npm run build` và `npm test` trước khi push.

### 8.2 Quy tắc khuyến nghị

Trước khi merge / nộp đồ án:

```bash
npm run build
npm test
```
