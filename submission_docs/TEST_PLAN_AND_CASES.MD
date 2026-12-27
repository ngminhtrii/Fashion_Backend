# TÀI LIỆU KẾ HOẠCH KIỂM THỬ VÀ KỊCH BẢN KIỂM THỬ

| Thuộc tính | Nội dung |
| --- | --- |
| **Đề tài** | FashionStore — Website cửa hàng thời trang nam |
| **Sinh viên** | Nguyễn Minh Trí — MSSV `21110858` |

---

## 1. Mục tiêu kiểm thử

- Xác minh các **Acceptance Criteria (AC)** trong SRS đối với nghiệp vụ cốt lõi: xác thực, phí ship, chuyển trạng thái đơn, validation đầu vào, API bảo vệ JWT.
- Đảm bảo **ca âm** (dữ liệu sai, thiếu token, tồn không đủ) và **ca biên** (ngưỡng miễn phí ship, OTP 6 số, mật khẩu 8 ký tự).
- **Tự động hóa:** Vitest (unit + API Supertest) trên CI, E2E UI và một số integration DB bổ sung bằng **UAT thủ công** (ghi trong biên bản demo / KPI-05).

---

## 2. Chiến lược bốn tầng kiểm thử

| Tầng                | Phạm vi                                                                         | Công cụ                             | Vị trí / ghi chú                                                                                                            |
| ------------------- | ------------------------------------------------------------------------------- | ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| **1 — Unit**        | Hàm thuần: phí ship, chuyển trạng thái đơn, Zod schema, import logic, mapper FE | **Vitest**                          | BE: `order.constants.test.ts`, `auth.schemas.test.ts`, `order-status-transitions.test.ts`, … FE: `category-display.test.ts` |
| **2 — Integration** | Repository + DB, transaction đặt hàng (khi bật cờ CI)                           | **Vitest + PostgreSQL**             | `RUN_DB_INTEGRATION_TESTS=true` trong GitHub Actions                                                                        |
| **3 — API**         | HTTP endpoint, middleware, mã lỗi 4xx                                           | **Supertest + Express** `app`       | `Fashion_Backend/src/app.http.test.ts`                                                                                      |
| **4 — E2E UI**      | Luồng Customer / Admin / Shipper trên trình duyệt                               | **Thủ công (UAT)** + checklist demo | Staging / local, có thể mở rộng Playwright/Cypress sau                                                                      |

---

## 3. Môi trường và lệnh chạy test

| Repo | Lệnh | Ghi chú |
| --- | --- | --- |
| **Fashion_Backend** | `npm test` | Toàn bộ Vitest |
| | `npm run test:coverage` | Báo cáo thư mục `coverage/` |
| | `npm run migrate` | Trước test DB trên máy local |
| **Fashion_Frontend** | `npm test` | Vitest unit |
| **CI** | `.github/workflows/ci.yml` (mỗi repo) | BE: build → migrate → `test:coverage` |

---

## 4. Ma trận test case (ánh xạ AC)

| Mã TC | Thuộc AC | Tầng | Tên kịch bản | Dữ liệu kiểm thử | Kết quả mong đợi | Tự động | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- | --- |
| TC-AUTH-01 | AC-AUTH-01-1 | Unit | Đăng ký — mật khẩu quá ngắn | `password: "short"` | Zod từ chối | Có — `auth.schemas.test.ts` | Pass |
| TC-AUTH-02 | AC-AUTH-01-1 | API | Đăng ký — payload không hợp lệ | POST `/api/v1/auth/register` name=A, email=bad, password=123 | **400**, `success: false` | Có — `app.http.test.ts` | Pass |
| TC-AUTH-03 | AC-AUTH-03-1 | API | Đăng nhập — email sai định dạng | `not-an-email` | **400** | Có — `app.http.test.ts` | Pass |
| TC-AUTH-04 | AC-AUTH-03-1 | API | Đăng nhập — body rỗng | `{}` | **400** | Có — `app.http.test.ts` | Pass |
| TC-AUTH-05 | AC-AUTH-03-1 | Integration | Đăng nhập — user không tồn tại | email CI, password sai | **401** khi `RUN_DB_INTEGRATION_TESTS=true` | Có — `app.http.test.ts` | Pass |
| TC-AUTH-06 | AC-AUTH-03-3 | API | `/auth/me` không gửi token | Không header Authorization | **401** | Có — `app.http.test.ts` | Pass |
| TC-AUTH-07 | AC-AUTH-02-1 | Unit | OTP không đúng 6 chữ số | otp length ≠ 6 | Validation lỗi | Có — `auth.schemas.test.ts` | Pass |
| TC-AUTH-08 | AC-AUTH-01-1 | Unit | Mật khẩu biên 7 ký tự | password 7 chars | Từ chối | Có — `auth.schemas.test.ts` | Pass |
| TC-AUTH-09 | AC-AUTH-01-1 | Unit | Xác nhận mật khẩu không khớp | reset password mismatch | Từ chối | Có — `auth.schemas.test.ts` | Pass |
| TC-ORD-01 | AC-ORD-01-5 | Unit | Phí ship khi subTotal = 0 | subTotal 0 | **30.000đ** | Có — `order.constants.test.ts` | Pass |
| TC-ORD-02 | AC-ORD-01-5 | Unit | Phí ship dưới ngưỡng 399.000đ | subTotal 398_999 | **30.000đ** | Có — `order.constants.test.ts` | Pass |
| TC-ORD-03 | AC-ORD-01-5 | Unit | Miễn phí ship tại ngưỡng | subTotal 399_000 | **0đ** | Có — `order.constants.test.ts` | Pass |
| TC-ORD-04 | AC-ORD-01-5 | Unit | Miễn phí ship trên ngưỡng | subTotal 449_000 | **0đ** | Có — `order.constants.test.ts` | Pass |
| TC-ORD-05 | AC-ORD-02-1 | Unit | Chuyển trạng thái hợp lệ | `pending` → `confirmed` | Không throw | Có — `order-status-transitions.test.ts` | Pass |
| TC-ORD-06 | AC-ORD-02-1 | Unit | Chuyển trạng thái không hợp lệ | `delivered` → `pending` | AppError **400** | Có — `order-status-transitions.test.ts` | Pass |
| TC-ORD-07 | AC-ORD-01-3 | Integration | Đặt hàng khi tồn kho = 0 | quantity=1, stock=0 | **400** Không đủ tồn | Script KPI-02 / UAT | Planned |
| TC-ORD-08 | AC-ORD-01-4 | Integration | Đặt hàng trừ kho trong transaction | Đủ tồn, COD | `inventory_deducted=true`, quantity giảm | UAT + truy vấn DB | Pass |
| TC-API-01 | — | API | Health check | GET `/health` | **200**, `success: true` | Có — `app.http.test.ts` | Pass |
| TC-API-02 | — | API | Route API không tồn tại | GET path lạ | **404** | Có — `app.http.test.ts` | Pass |
| TC-FE-01 | AC-PROD-02-1 | Unit | Nhãn loại danh mục trim | `categoryTypeLabel(" Áo ")` | `"Áo"` | Có — `category-display.test.ts` | Pass |
| TC-FE-02 | AC-PROD-02-3 | Unit | Đơn vị hiển thị theo loại | Giày / Áo | `đôi` / `cái` | Có — `category-display.test.ts` | Pass |
| TC-IMP-01 | UC-PROD-01 | Unit | Parse dòng import Excel hợp lệ | Template import | Giá, SKU, tồn đúng | Có — `product-import.logic.test.ts` | Pass |
| TC-PAY-01 | AC-PAY-01-1 | E2E | VNPay callback chữ ký không hợp lệ | Query giả mạo | Không đánh paid | UAT sandbox | Pass (demo) |
| TC-PAY-02 | AC-PAY-01-2 | E2E | VNPay thanh toán thành công | Sandbox hợp lệ | `payment_status=paid` | UAT sandbox | Pass (demo) |
| TC-E2E-01 | AC-ORD-01-1 | E2E | Giỏ rỗng — không đặt hàng | Không item chọn | Nút đặt hàng disabled | UAT checklist | Pass (demo) |
| TC-E2E-02 | AC-ORD-01-7 | E2E | Luồng COD hoàn chỉnh | Customer | Đơn `pending`, có history | UAT | Pass (demo) |
| TC-E2E-03 | AC-ORD-02-2 | E2E | Admin xác nhận & phân công shipper | Đơn pending | `awaiting_shipper` | UAT | Pass (demo) |
| TC-E2E-04 | AC-SHIP-01-2 | E2E | Shipper giao hàng thành công | Đơn được gán | `delivered` | UAT | Pass (demo) |
| TC-E2E-05 | AC-ORD-03-3 | E2E | Hủy đơn hoàn kho | Hủy thành công | Tồn tăng lại đúng biến thể | UAT + KPI-04 | Pass (demo) |
| TC-NEG-01 | AC-AUTH-03-2 | E2E | Đăng nhập chưa verify OTP | `is_verified=false` | **403** | UAT | Pass (demo) |
| TC-BND-01 | AC-CART-01-2 | E2E | Số lượng giỏ vượt tồn | quantity > stock | FE/BE từ chối | UAT | Pass (demo) |

---

## 5. Ca âm và ca biên

| Nhóm | Ví dụ trong FashionStore | Test case |
| --- | --- | --- |
| **Ca âm** | Email sai, body rỗng, không JWT, login sai, chuyển trạng thái sai | TC-AUTH-03–06, TC-ORD-06, TC-API-02 |
| **Ca biên** | Mật khẩu 7/8 ký tự, OTP 6 số, subTotal 398_999 vs 399_000, tồn = 0 | TC-AUTH-07, TC-ORD-02–03, TC-ORD-07, TC-BND-01 |
| **Bảo mật** | Gọi API protected không token | TC-AUTH-06 |

---

## 6. Danh mục mã nguồn test tự động

### Fashion_Backend

| File | Nội dung |
| --- | --- |
| `src/app.http.test.ts` | Health, 404, login/register validation, 401 |
| `src/dto/auth/auth.schemas.test.ts` | Zod đăng ký, OTP, đổi mật khẩu |
| `src/common/constants/order.constants.test.ts` | `calcShippingFee` |
| `src/domain/order/order-status-transitions.test.ts` | Ma trận trạng thái đơn / thanh toán / ship |
| `src/service/product/product-import.logic.test.ts` | Import Excel |
| `src/common/utils/cloudinary-storage.test.ts` | Đường dẫn lưu upload |
| `src/service/weekly-digest.window.test.ts` | Cửa sổ gửi digest |
| `src/dto/brand/response/brand.response.test.ts` | DTO brand |
| `src/dto/brand/param/create-brand.param.test.ts` | Param tạo brand |

### Fashion_Frontend

| File | Nội dung |
| --- | --- |
| `src/utils/category-display.test.ts` | Nhãn danh mục, đơn vị `cái`/`đôi` |

---

## 7. Kiểm thử thủ công (E2E / UAT)

Theo kịch bản demo [COMMITMENT_STEP3.MD](./COMMITMENT_STEP3.MD) mục 4:

1. Đăng nhập Customer (đã OTP) → xem sản phẩm, chọn biến thể (màu + size).
2. Giỏ hàng, mã giảm giá → đặt **COD** hoặc **VNPay sandbox**.
3. Admin xác nhận đơn, phân công shipper.
4. Shipper cập nhật đến **delivered**, khách theo dõi lịch sử.
5. Minh họa **hủy đơn** / duyệt hủy và kiểm tra hoàn kho (VNPay: ghi nhận hoàn tiền).

Ghi **biên bản UAT** và phiếu **SUS** (KPI-05, ≥10 người, ≥90% hoàn thành tác vụ).

**Defect:** Không lỗi Critical/Blocker tại bảo vệ, lỗi nhỏ ghi trong nhật ký tiến độ.
