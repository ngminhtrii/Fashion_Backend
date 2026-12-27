# HỒ SƠ RÀ SOÁT MÃ VÀ KIỂM SOÁT AI

| Thuộc tính | Nội dung |
| --- | --- |
| **Đề tài** | FashionStore |
| **Sinh viên** | Nguyễn Minh Trí — MSSV `21110858` |

---

## 1. Nguyên tắc chung

1. AI là **công cụ tham khảo**, quyết định cuối thuộc sinh viên.
2. Không gửi secret hoặc dữ liệu cá nhân thật trong prompt.
3. Khi AI mâu thuẫn tài liệu chính thức (`SRS_SDD`, `COMMITMENT_STEP3`, mã nguồn) → **ưu tiên tài liệu & mã đã kiểm thử**.

---

## 2. Checklist rà soát mã sau khi dùng AI

Đánh dấu ✓ trước mỗi commit quan trọng hoặc trước mốc nộp hồ sơ.

### 2.1. Tất cả thay đổi

| #   | Hạng mục                                                                                         | ✓   |
| --- | ------------------------------------------------------------------------------------------------ | --- |
| R1  | Diff chỉ chứa phạm vi yêu cầu, không refactor lan man                                            | ✓   |
| R2  | Không có API key, password, connection string trong diff                                         | ✓   |
| R3  | Tên file/thư mục đúng convention ([CODING_CONVENTIONS](./quality_reports/CODING_CONVENTIONS.MD)) | ✓   |
| R4  | Không import thư viện mới trùng chức năng hiện có                                                | ✓   |
| R5  | Message commit mô tả đúng việc đã làm                                                            | ✓   |

### 2.2. Backend (`Fashion_Backend`)

| # | Hạng mục | ✓ |
| --- | --- | --- |
| B1 | Route → controller → service → repository, không SQL trong controller | ✓ |
| B2 | Body/query validate bằng **Zod** trước nghiệp vụ | ✓ |
| B3 | Lỗi nghiệp vụ: `AppError` + `error.middleware` | ✓ |
| B4 | Chuyển trạng thái đơn qua `order-status-transitions` / `ORDER_NEXT` | ✓ |
| B5 | Transaction đặt hàng / hủy: trừ/hoàn kho đúng `inventory_deducted` | ✓ |
| B6 | SQL mới hoặc sửa nằm trong `database/mapper/**/*.xml` | ✓ |
| B7 | `npm run build` và `npm test` pass | ✓ |

### 2.3. Frontend (`Fashion_Frontend`)

| # | Hạng mục | ✓ |
| --- | --- | --- |
| F1 | Gọi API qua repository/axios instance, không hard-code URL lạ | ✓ |
| F2 | Route guard phân quyền Customer / Admin / Shipper | ✓ |
| F3 | Không mock JWT / dữ liệu admin giả trên môi trường nghiệm thu | ✓ |
| F4 | `npm run lint`, `npm test`, `npm run build` pass (CI) | ✓ |
| F5 | UI loading / error / empty cho luồng async chính | ✓ |

### 2.4. Tài liệu do AI soạn (`submission_docs`)

| # | Hạng mục | ✓ |
| --- | --- | --- |
| D1 | Use case / AC khớp mã (đối chiếu ngẫu nhiên ≥ 5 điểm) | ✓ |
| D2 | Sơ đồ Mermaid render được, sequence đúng cú pháp | ✓ |
| D3 | Không bịa NFR số liệu, tham chiếu KPI trong `COMMITMENT_STEP3` | ✓ |
| D4 | Không mô tả công nghệ không dùng (MongoDB, v.v.) | ✓ |
| D5 | Test case trong `TEST_PLAN` trỏ tới file `*.test.ts` thật | ✓ |

### 2.5. Kiểm thử bổ sung sau gợi ý AI

| #   | Hạng mục                                             | ✓   |
| --- | ---------------------------------------------------- | --- |
| T1  | Luồng đăng nhập / refresh / logout                   | ✓   |
| T2  | Đặt hàng COD: đủ tồn / thiếu tồn                     | ✓   |
| T3  | VNPay sandbox: return + IPN (nếu cấu hình)           | ✓   |
| T4  | Admin phân công shipper, shipper cập nhật trạng thái | ✓   |
| T5  | Hủy đơn: hoàn kho + coupon (theo FEAT-06)            | ✓   |

---

### 2.6. Biên bản đối chiếu D1 (mẫu ≥ 5 điểm — 28/12/2026)

| AC / UC | Nội dung SRS | Minh chứng trong mã / test |
| --- | --- | --- |
| AC-ORD-01-5 | Phí ship / miễn phí từ `399.000đ` | `src/common/constants/order.constants.test.ts` |
| AC-AUTH-03-1 | Login validate email/password | `src/app.http.test.ts`, `dto/auth/auth.schemas.test.ts` |
| AC-ORD-02-1 | Chuyển trạng thái đơn hợp lệ | `src/domain/order/order-status-transitions.test.ts` |
| AC-ORD-01-4 | Trừ kho khi checkout (`inventory_deducted`) | `src/service/order.service.ts` — `commitCheckout` |
| AC-CART / UAT06 | Mã giảm giá (BE chuẩn hóa) | `src/dto/coupon/coupon.schemas.ts` |

---

## 3. Bảo mật trong prompt (Prompt security)

### 3.1. Không được đưa vào prompt

| Loại | Ví dụ | Thay thế an toàn |
| --- | --- | --- |
| File `.env` | `JWT_ACCESS_SECRET=...` | “biến môi trường JWT đã cấu hình local” |
| Database | Connection string + password thật | “PostgreSQL local, tên DB `fashion_db`” |
| VNPay | `VNPAY_HASH_SECRET`, TMN production | “sandbox VNPay theo `.env.example`” |
| Email | `EMAIL_PASS`, mật khẩu ứng dụng Gmail | “SMTP đã cấu hình, không paste pass” |
| Cloudinary | API secret | “Cloudinary đã cấu hình qua env” |
| Người dùng thật | Email/phone khách hàng trong `dump.sql` | “tài khoản demo trong dump / seed” |
| Gemini | `GEMINI_API_KEY` | “API key đọc từ env, không dán key” |

### 3.2. Được phép đưa vào prompt

- Đoạn mã **đã che secret** hoặc chỉ signature hàm / cấu trúc thư mục.
- Tên file, tên route public, lỗi build/test **không chứa token**.
- Yêu cầu phân tích nghiệp vụ **không kèm** dữ liệu cá nhân.

### 3.3. Xử lý khi lỡ dán nhạy cảm

1. **Xoá** nội dung nhạy cảm khỏi chat nếu công cụ cho phép, không commit file đó.
2. **Đổi** secret trên dịch vụ (JWT rotate, đổi pass DB, regenerate API key) nếu đã lộ.
3. Ghi nhận sự cố ngắn trong nhật ký cá nhân (không cần ghi secret vào repo).

### 3.4. Kiểm tra trước khi push

```bash
# Không track .env (đã .gitignore)
git ls-files .env

# Quét chuỗi giống secret
```

---

## 4. Quy trình review theo từng lần dùng AI (rút gọn)

```text
Prompt → AI trả lời
  → Đọc toàn bộ, đánh dấu chỗ nghi ngờ (API không tồn tại, nghiệp vụ lệch SRS)
  → Chỉ áp dụng phần phù hợp
  → Checklist Mục 2 (nhánh BE/FE/Docs)
  → Chạy build + test
  → Commit
```

---

## 5. Giấy phép và nguồn mã AI gợi ý

- Thư viện npm: tuân `package.json` / license từng package (MIT, Apache, …).
- Đoạn mã AI sinh ra được coi là **mã của sinh viên** sau khi đã review, chỉnh sửa và gán trách nhiệm kiểm thử.
- Không copy nguyên văn bài blog/Stack Overflow **không** rõ license mà không trích dẫn (ưu tiên tự viết theo gợi ý logic).