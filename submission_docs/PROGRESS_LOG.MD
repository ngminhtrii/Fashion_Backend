# NHẬT KÝ THEO DÕI TIẾN ĐỘ ĐỊNH KỲ

| Thuộc tính | Nội dung |
| --- | --- |
| **Đề tài** | Xây dựng Website cửa hàng thời trang nam (FashionStore) |
| **Sinh viên** | Nguyễn Minh Trí — MSSV `21110858` |
| **Giảng viên hướng dẫn** | ThS. Nguyễn Minh Đạo |
| **Thời gian đồ án** | 13 tuần (21/09/2026 – 20/12/2026) |

---

## Tổng hợp tần suất

| Kỳ báo cáo | Tuần  | Ngày báo cáo GVHD | Đã xác nhận GVHD |
| ---------- | ----- | ----------------- | ---------------- |
| 1          | 1–2   | 04/10/2026        | ☐                |
| 2          | 3–4   | 18/10/2026        | ☐                |
| 3          | 5–6   | 01/11/2026        | ☐                |
| 4          | 7–8   | 15/11/2026        | ☐                |
| 5          | 9–10  | 29/11/2026        | ☐                |
| 6          | 11–12 | 13/12/2026        | ☐                |
| 7          | 13    | 20/12/2026        | ☐                |

---

## Tuần 1–2 (21/09–04/10/2026)

### Việc đã làm

- Khảo sát giao diện và luồng mua hàng trên website thời trang tham khảo (**YaMe**, **ICONDENIM**): đăng ký/đăng nhập, danh sách–chi tiết sản phẩm, giỏ hàng, thanh toán, khu vực quản trị.
- Tổng hợp bảng so sánh chức năng, điểm mạnh/yếu, ghi nhận nhu cầu **quản lý biến thể màu–size** và **theo dõi đơn hàng**.
- Xác định sơ bộ ba tác nhân **Customer**, **Admin**, **Shipper** và phạm vi một cửa hàng (không marketplace).
- Soạn nháp mục lục tài liệu phân tích yêu cầu (nhóm chức năng, quy trình đặt hàng–giao hàng–hủy đơn).

### Vướng mắc

- Khó thu thập luồng **shipper** trên site tham khảo (chủ yếu suy luận từ mô hình vận hành nội bộ).
- Chưa thống nhất danh sách chức năng.

### Kế hoạch tiếp theo

- Hoàn thiện tài liệu phạm vi và tiêu chí nghiệm thu, chốt stack **React + Express + PostgreSQL**.
- Vẽ sơ đồ use case / quy trình nghiệp vụ chính (đặt hàng, VNPay, phân công giao hàng, hủy đơn).

---

## Tuần 3–4 (05/10–18/10/2026)

### Việc đã làm

- Xác nhận thiết kế dùng kiến trúc **Client–Server**, REST API, phác thảo ERD (tài khoản, sản phẩm, biến thể, tồn kho, giỏ, đơn, thanh toán, mã giảm giá).
- Kiểm tra, cập nhật cấu hình PostgreSQL, migration SQL, module đăng ký, xác minh email OTP, đăng nhập JWT + refresh cookie HTTP-only.
- Phân quyền route theo vai trò **CUSTOMER / ADMIN / SHIPPER** ở backend và guard phía frontend.

### Kế hoạch tiếp theo

- Kiểm tra, cập nhật CRUD danh mục, thương hiệu, màu, kích thước, sản phẩm và biến thể phía admin.
- Upload ảnh sản phẩm.

---

## Tuần 5–6 (19/10–01/11/2026)

### Việc đã làm

- Hoàn thiện API và giao diện admin: danh mục, thương hiệu, thuộc tính, biến thể, cập nhật tồn kho theo cặp kích thước–màu.
- Trang khách: danh sách, lọc, tìm kiếm, chi tiết sản phẩm (chọn biến thể), bộ sản phẩm (collection), gửi câu hỏi sản phẩm.

### Kế hoạch tiếp theo

- Giỏ hàng, wishlist, luồng checkout (COD), kiểm tra tồn kho khi đặt hàng.

---

## Tuần 7–8 (02/11–15/11/2026)

### Việc đã làm

- Giỏ hàng theo biến thể, yêu thích, đặt hàng COD có kiểm tra tồn, áp mã giảm giá, trừ kho trong transaction.
- Module đơn hàng đa vai trò: admin xác nhận, phân công shipper, shipper cập nhật trạng thái giao, khách theo dõi đơn.
- Xử lý hủy đơn (hoàn kho, hoàn lượt mã) theo trạng thái cho phép.
- Soạn [COMMITMENT_STEP3.md](./COMMITMENT_STEP3.md) (FEAT-01→06, KPI), thống nhất phạm vi với GVHD trước hạn **23/11/2026**.

### Kế hoạch tiếp theo

- Tích hợp **VNPay** (tạo URL, callback IPN/return, đồng bộ trạng thái thanh toán).
- Email thông báo đơn hàng, dashboard thống kê admin.

---

## Tuần 9–10 (16/11–29/11/2026)

### Việc đã làm

- Luồng **VNPay**: tạo giao dịch, redirect, xác minh chữ ký callback, cập nhật `payment_status` và đơn hàng.
- Quản lý banner/trang chủ, mã giảm giá, dashboard doanh thu/đơn hàng (biểu đồ Chart.js / MUI X Charts).
- Thông báo đơn hàng qua **Nodemailer**, ghi log lỗi tích hợp thanh toán.
- Nộp/chốt cam kết Bước 3, cập nhật [LIST_TASK.md](./LIST_TASK.md) (mục tiêu, công nghệ).

### Kế hoạch tiếp theo

- Đánh giá sản phẩm, blog, tích hợp **Gemini** gợi ý/chat, cron bản tin.
- Kiểm thử liên thông toàn hệ thống, bắt đầu CI.

---

## Tuần 11–12 (30/11–13/12/2026)

### Việc đã làm

- Chức năng đánh giá sản phẩm, quản lý review, module bài viết/blog (admin + trang khách).
- Tích hợp **Google Generative AI** (gợi ý/chat), import sản phẩm Excel (`exceljs`).
- `node-cron` gửi bản tin định kỳ, kiểm thử thủ công các luồng Customer → Admin → Shipper.
- Backend: **Vitest + Supertest** (auth, order transition, HTTP smoke), script `npm run migrate`.
- Frontend: CI (lint, build, test), gỡ mock đăng nhập admin, mapper shipper tách khỏi dữ liệu giả.

### Kế hoạch tiếp theo

- Kiểm thử tổng thể, sửa defect, README cài đặt, docker-compose PostgreSQL, mở rộng coverage KPI tồn kho.
- Hoàn thiện hồ sơ nghiệm thu (nhật ký tiến độ, test report).

---

## Tuần 13 (14/12–20/12/2026)

### Việc đã làm

- Chạy regression các luồng: đăng ký–đăng nhập, đặt hàng COD/VNPay, phân công giao, hủy đơn.
- Pipeline **GitHub Actions** FE (lint, test, build) chạy xanh, BE CI build + migrate + test.
- Sửa lỗi UI phát hiện khi build.

### Kế hoạch tiếp theo

- (Sau 20/12) Hoàn thiện luận văn, slide bảo vệ, bổ sung báo cáo coverage và user testing.