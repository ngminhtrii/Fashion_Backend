# Fashion_Backend — FashionStore API

API REST cho đồ án **Xây dựng Website cửa hàng thời trang nam** (FashionStore): **Node.js**, **Express**, **TypeScript**, **PostgreSQL**.

---

## 🔧 Cài đặt và triển khai

### Yêu cầu hệ thống

| Thành phần | Phiên bản gợi ý |
| --- | --- |
| **Node.js** | >= 20.x |
| **PostgreSQL** | >= 14.x (local, Docker hoặc cloud) |
| **Git** | Bất kỳ bản hiện đại |
| **npm** | Đi kèm Node.js |

Tuỳ chọn: **Docker Desktop** (chạy PostgreSQL bằng `docker compose`).

---

### Bước 1: Clone repository

```bash
git clone https://github.com/ngminhtrii/Fashion_Backend
cd Fashion_Backend
```

*(Thay* `<URL_REPOSITORY_BACKEND>` *bằng link Git của bạn.)*

---

### Bước 2: Cài đặt dependencies

```bash
npm install
```

Hoặc dùng lockfile chính xác (khuyến nghị cho CI / nộp đồ án):

```bash
npm ci
```

---

### Bước 3: Thiết lập cơ sở dữ liệu

**Cách A — Import file dump (nhanh, có sẵn dữ liệu test):**

1. Tạo database PostgreSQL (ví dụ tên `fashion_db`).
2. Import [`database/dump.sql`](database/dump.sql) bằng **Navicat** (*Execute SQL File*) hoặc:

```bash
psql -U postgres -d fashion_db -f database/dump.sql
```

**Cách B — Chạy migration từ mã nguồn:**

```bash
npm run migrate
```

Sau đó có thể bổ sung dữ liệu thủ công hoặc dùng tài khoản bootstrap (xem Bước 4 — `ADMIN_EMAIL` / `ADMIN_PASSWORD`).

**PostgreSQL bằng Docker (tuỳ chọn):**

```bash
docker compose up -d postgres
```

Mặc định trong `docker-compose.yml`: user `postgres`, password `postgres`, database `fashion_db`, cổng **5432**.

---

### Bước 4: Thiết lập biến môi trường

Tạo file `.env` trong thư mục gốc (tham khảo [`.env.example`](.env.example)):

```env
# Server
PORT=5005
NODE_ENV=development

# Database (PostgreSQL)
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/fashion_db

# JWT
JWT_ACCESS_SECRET=your_jwt_access_secret
JWT_REFRESH_SECRET=your_jwt_refresh_secret
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# Cloudinary
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Email (OTP, thông báo)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password
EMAIL_FROM="Fashion Store <your_email@gmail.com>"

# Frontend (CORS)
CLIENT_URL=http://localhost:5173

# VNPay
VNPAY_TMN_CODE=your_vnpay_tmn_code
VNPAY_HASH_SECRET=your_vnpay_hash_secret
VNPAY_URL=https://sandbox.vnpaytest.vn/paymentv2/vpcpay.html
VNPAY_RETURN_URL=http://localhost:5173/payment/vnpay-return
# IPN (cấu hình trên cổng VNPay): http://localhost:5005/api/v1/payment/vnpay-ipn

# Admin bootstrap (tạo / nâng quyền admin lúc khởi động)
ADMIN_NAME=Quản trị viên
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=your_strong_password_min_8_chars

# Cron & bản tin (tuỳ chọn)
CRON_SECRET=your_cron_secret

# Gemini AI (tuỳ chọn)
GEMINI_API_KEY=your_gemini_api_key
AI_ENABLED=true
GEMINI_MODEL=gemini-2.5-flash
```

> **Lưu ý:** Dự án dùng **PostgreSQL**, không dùng MongoDB. Chuỗi kết nối đặt trong `DATABASE_URL`.

---

### Bước 5: Chạy ứng dụng

**Development (hot-reload):**

```bash
npm run dev
```

**Production:**

```bash
npm run build
npm start
```

Server API: **http://localhost:5005**

Kiểm tra sức khoẻ:

```bash
curl http://localhost:5005/health
```

---

## 📜 Scripts hữu ích

| Lệnh | Mô tả |
| --- | --- |
| `npm run dev` | Chạy API development |
| `npm run build` | Biên dịch TypeScript → `dist/` |
| `npm start` | Chạy bản đã build |
| `npm run migrate` | Áp dụng migration SQL (Liquibase) |
| `npm test` | Kiểm thử Vitest |
| `npm run test:coverage` | Test kèm báo cáo coverage |

---

## 🌐 API & tích hợp

- Base path: `/api/v1`
- Xác thực: JWT (access token) + refresh token (HTTP-only cookie)
- Thanh toán VNPay: return URL phía FE; IPN/verify phía BE tại `/api/v1/payment/...`

---

## 🧪 CI

GitHub Actions (`.github/workflows/ci.yml`): `npm ci` → `build` → `migrate` (PostgreSQL service) → `test:coverage`.