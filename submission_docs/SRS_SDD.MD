# ĐẶC TẢ YÊU CẦU VÀ THIẾT KẾ HỆ THỐNG

| Thuộc tính | Nội dung |
| --- | --- |
| **Đề tài** | Xây dựng Website cửa hàng thời trang nam (**FashionStore**) |
| **Sinh viên** | Nguyễn Minh Trí — MSSV `21110858` |
| **GVHD** | ThS. Nguyễn Minh Đạo |

---

## 1. Tổng quan hệ thống

FashionStore là website TMĐT **một cửa hàng** thời trang nam, kiến trúc **Client–Server**: React (Vite) gọi **REST API** Express (TypeScript), dữ liệu lưu **PostgreSQL** (truy vấn **MyBatis XML**). Tác nhân: **Customer**, **Admin**, **Shipper**, **VNPay** (cổng thanh toán).

---

## 2. Danh mục Use Case

| Mã UC       | Tên Use Case                                  | Tác nhân chính           | Tham chiếu mã                    |
| ----------- | --------------------------------------------- | ------------------------ | -------------------------------- |
| UC-AUTH-01  | Đăng ký tài khoản                             | Khách (chưa đăng nhập)   | `auth.schemas` / `auth.service`  |
| UC-AUTH-02  | Xác minh email bằng OTP                       | Khách                    | `AuthMapper.xml` `createOtp`     |
| UC-AUTH-03  | Đăng nhập / làm mới phiên                     | Customer, Admin, Shipper | `jwt.ts`, `session`              |
| UC-AUTH-04  | Đăng xuất                                     | Người dùng đã đăng nhập  | `auth.service`                   |
| UC-PROD-01  | Quản lý danh mục, sản phẩm, biến thể, tồn kho | Admin                    | `product.*`, `variant_size`      |
| UC-PROD-02  | Duyệt, tìm kiếm, lọc, xem chi tiết sản phẩm   | Customer                 | FE catalog, API product          |
| UC-CART-01  | Quản lý giỏ hàng và danh sách yêu thích       | Customer                 | `cart`, `wishlist`               |
| UC-ORD-01   | **Đặt hàng trực tuyến** (COD hoặc VNPay)      | Customer                 | `order.service` `commitCheckout` |
| UC-PAY-01   | Xác nhận kết quả thanh toán VNPay             | VNPay, Hệ thống          | `payment` module                 |
| UC-ORD-02   | Quản lý đơn, xác nhận, phân công shipper      | Admin                    | `order-status-transitions`       |
| UC-SHIP-01  | Nhận đơn và cập nhật trạng thái giao hàng     | Shipper                  | `SHIPPER_VISIBLE_STATUSES`       |
| UC-ORD-03   | Hủy đơn / duyệt yêu cầu hủy / hoàn kho        | Customer, Admin          | FEAT-06                          |
| UC-PROMO-01 | Áp dụng và quản lý mã giảm giá                | Customer, Admin          | `coupon.schemas`                 |
| UC-REV-01   | Đánh giá sản phẩm                             | Customer                 | `review`                         |
| UC-AI-01    | Gợi ý / chat AI (Gemini)                      | Customer                 | `@google/generative-ai`          |

---

## 3. Use Case & Acceptance Criteria

### UC-AUTH-01 — Đăng ký tài khoản

| ID | Acceptance Criteria |
| --- | --- |
| AC-AUTH-01-1 | Họ tên ≥ 2 ký tự, email hợp lệ, mật khẩu **8–100** ký tự; vi phạm → HTTP **400** và thông báo Zod. |
| AC-AUTH-01-2 | Email đã tồn tại → từ chối đăng ký trùng. |
| AC-AUTH-01-3 | Sau đăng ký thành công, tài khoản `is_verified = false` cho đến khi xác minh OTP. |
| AC-AUTH-01-4 | Hệ thống gửi email OTP (6 chữ số); nội dung email ghi hạn **15 phút**. |

### UC-AUTH-02 — Xác minh email OTP

| ID | Acceptance Criteria |
| --- | --- |
| AC-AUTH-02-1 | OTP phải đúng **6** chữ số; sai → HTTP **400**. |
| AC-AUTH-02-2 | OTP hết hạn (DB: `NOW() + 15 minutes`) hoặc đã dùng → từ chối. |
| AC-AUTH-02-3 | Xác minh thành công → `is_verified = true`, cho phép đăng nhập. |

### UC-AUTH-03 — Đăng nhập

| ID | Acceptance Criteria |
| --- | --- |
| AC-AUTH-03-1 | Sai email/mật khẩu → HTTP **401** (không tiết lộ trường nào sai). |
| AC-AUTH-03-2 | `is_verified = false` → HTTP **403**, không cấp token. |
| AC-AUTH-03-3 | Đăng nhập thành công → access JWT (mặc định hết hạn **15m**), refresh token lưu `session` (cookie HTTP-only). |
| AC-AUTH-03-4 | Route `/api/auth/*` áp rate limit **80** yêu cầu / **15 phút** / IP (khi bật `rateLimitEnabled`). |

### UC-AUTH-04 — Đăng xuất

| ID | Acceptance Criteria |
| --- | --- |
| AC-AUTH-04-1 | Thu hồi refresh token phiên hiện tại; client xóa access token. |
| AC-AUTH-04-2 | Yêu cầu sau đăng xuất với token cũ → HTTP **401**. |

### UC-PROD-01 — Quản lý sản phẩm & tồn kho (Admin)

| ID | Acceptance Criteria |
| --- | --- |
| AC-PROD-01-1 | Chỉ role **admin** gọi được API tạo/sửa/xóa sản phẩm, biến thể. |
| AC-PROD-01-2 | Mỗi biến thể có tồn theo cặp `(variant_id, size_id)` trong `variant_size.quantity` (số nguyên ≥ 0). |
| AC-PROD-01-3 | Ảnh sản phẩm upload qua Cloudinary (hoặc local tùy cấu hình). |

### UC-PROD-02 — Duyệt sản phẩm (Customer)

| ID | Acceptance Criteria |
| --- | --- |
| AC-PROD-02-1 | Danh sách hỗ trợ lọc/theo danh mục, thương hiệu; chỉ hiển thị sản phẩm active. |
| AC-PROD-02-2 | Trang chi tiết bắt buộc chọn **màu + size** trước khi thêm giỏ. |
| AC-PROD-02-3 | Hiển thị giá sau giảm và số lượng tồn khả dụng của biến thể đã chọn. |

### UC-CART-01 — Giỏ hàng & yêu thích

| ID | Acceptance Criteria |
| --- | --- |
| AC-CART-01-1 | Mỗi user một `cart`; thêm cùng biến thể + size → cộng `quantity`. |
| AC-CART-01-2 | Không cho `quantity` vượt `variant_size.quantity` hiện có. |
| AC-CART-01-3 | Wishlist lưu theo user, không trừ tồn kho. |

### UC-ORD-01 — Đặt hàng trực tuyến

| ID | Acceptance Criteria |
| --- | --- |
| AC-ORD-01-1 | Giỏ không có mục được chọn hoặc tổng = 0 → FE **vô hiệu hóa** nút đặt hàng / API từ chối. |
| AC-ORD-01-2 | Checkout yêu cầu địa chỉ giao hàng hợp lệ (`addressId`). |
| AC-ORD-01-3 | Trước khi tạo đơn, hệ thống kiểm tra **đủ tồn** từng dòng; thiếu → HTTP **400** (*Không đủ tồn kho…*). |
| AC-ORD-01-4 | Tạo đơn thành công trong **một transaction DB**: ghi `order` + `order_item`, trừ `variant_size.quantity`, tăng lượt dùng coupon (nếu có), xóa mục giỏ đã chọn, đặt `inventory_deducted = true`. |
| AC-ORD-01-5 | Phí ship: **30.000đ** nếu tạm tính < **399.000đ**; ngược lại **0đ** (`calcShippingFee`). |
| AC-ORD-01-6 | COD: `payment_status` ban đầu `unpaid`/`pending` theo luồng; VNPay: tạo giao dịch pending và URL redirect. |
| AC-ORD-01-7 | Đơn mới có `status = pending`, ghi `order_status_history` mục *Order placed*. |

### UC-PAY-01 — Thanh toán VNPay

| ID | Acceptance Criteria |
| --- | --- |
| AC-PAY-01-1 | Chỉ chấp nhận callback có chữ ký hợp lệ từ VNPay. |
| AC-PAY-01-2 | Thanh toán thành công → cập nhật `payment_status = paid`, ghi lịch sử thanh toán. |
| AC-PAY-01-3 | Thanh toán thất bại → `failed`, đơn vẫn tồn tại theo quy tắc hủy/xử lý sau. |

### UC-ORD-02 — Quản lý đơn (Admin)

| ID | Acceptance Criteria |
| --- | --- |
| AC-ORD-02-1 | Admin xác nhận đơn `pending` → `confirmed` chỉ khi `assertOrderStatusTransition` cho phép. |
| AC-ORD-02-2 | Phân công shipper → chuyển sang `awaiting_shipper` (hoặc luồng tương đương trong `ORDER_NEXT`). |
| AC-ORD-02-3 | Mọi đổi trạng thái ghi vào `order_status_history` (người cập nhật, ghi chú). |

### UC-SHIP-01 — Giao hàng (Shipper)

| ID | Acceptance Criteria |
| --- | --- |
| AC-SHIP-01-1 | Shipper chỉ xem/cập nhật đơn thuộc tập trạng thái `SHIPPER_VISIBLE_STATUSES`. |
| AC-SHIP-01-2 | Chuyển trạng thái giao hàng phải khớp `ORDER_NEXT` (ví dụ `picked_up` → `delivering` → `delivered`). |
| AC-SHIP-01-3 | Giao thất bại → `delivery_failed`, admin xử lý `awaiting_retry` / `awaiting_return`. |

### UC-ORD-03 — Hủy đơn & hoàn kho

| ID | Acceptance Criteria |
| --- | --- |
| AC-ORD-03-1 | Khách hủy trực tiếp khi `status = pending` (và theo quy tắc thanh toán VNPay trong cam kết). |
| AC-ORD-03-2 | Đơn đã xác nhận/chuẩn bị: khách tạo yêu cầu hủy, admin duyệt/từ chối. |
| AC-ORD-03-3 | Hủy thành công và đã trừ kho → **hoàn** đúng số lượng từng biến thể trên `order_item`. |
| AC-ORD-03-4 | Hoàn lượt sử dụng mã giảm giá nếu đơn đã dùng coupon. |
| AC-ORD-03-5 | VNPay đã `paid` bị hủy được duyệt → ghi nhận hoàn tiền trên hệ thống (**không** gọi API hoàn tiền VNPay). |

### UC-PROMO-01 — Mã giảm giá

| ID | Acceptance Criteria |
| --- | --- |
| AC-PROMO-01-1 | Mã `min` 3 ký tự, có `minOrderValue`, thời hạn và số lượt dùng. |
| AC-PROMO-01-2 | Đơn không đạt ngưỡng tạm tính → không áp dụng được. |

### UC-REV-01 — Đánh giá sản phẩm

| ID | Acceptance Criteria |
| --- | --- |
| AC-REV-01-1 | Chỉ customer đã mua (theo quy tắc nghiệp vụ) được đánh giá; có thể kèm ảnh. |
| AC-REV-01-2 | Admin có thể kiểm duyệt/ẩn đánh giá vi phạm. |

### UC-AI-01 — Gợi ý AI

| ID | Acceptance Criteria |
| --- | --- |
| AC-AI-01-1 | API AI rate limit **150** yêu cầu / **15 phút** / IP (khi bật). |
| AC-AI-01-2 | Lỗi quota Gemini → thông báo thân thiện, không làm sập luồng mua hàng. |

---

## 4. Business Rules (Quy tắc nghiệp vụ)

| Mã | Mô tả | Nguồn / kiểm chứng |
| --- | --- | --- |
| **BR-01** | Mật khẩu đăng ký/đổi mật khẩu: độ dài **8–100** ký tự. | `passwordField` trong `auth.schemas.ts` |
| **BR-02** | Đăng nhập bắt buộc `is_verified = true`. | `auth.service.ts` |
| **BR-03** | OTP email có hiệu lực **15 phút**, dùng một lần. | `AuthMapper.xml` `createOtp` |
| **BR-04** | Phân quyền: `user` / `admin` / `shipper` — middleware kiểm tra JWT `role`. | `auth.constants`, middleware |
| **BR-05** | Tồn kho quản lý tại `variant_size.quantity` theo từng size của biến thể. | DB + `decrementVariantSize` |
| **BR-06** | Đặt hàng: kiểm tra tồn → tạo đơn → trừ kho trong **cùng transaction**; cờ `inventory_deducted`. | `commitCheckout` |
| **BR-07** | Không cho phép chuyển `order.status` ngoài ma trận `ORDER_NEXT`. | `order-status-transitions.ts` |
| **BR-08** | Chuyển `payment_status` và `shipping_status` theo ma trận `PAYMENT_NEXT`, `SHIPPING_NEXT`. | Cùng file domain |
| **BR-09** | Miễn phí vận chuyển khi `sub_total ≥ 399_000` VND. | `order.constants.ts` |
| **BR-10** | Mặc định phí ship **30_000** VND. | `DEFAULT_SHIPPING_FEE` |
| **BR-11** | Hủy đơn thành công → hoàn kho nếu `inventory_deducted = true`. | `restoreInventoryIfDeducted` |
| **BR-12** | VNPay đã thanh toán + hủy được duyệt → chỉ **ghi nhận** hoàn tiền, không refund API. | `SCOPE_PROJECT` §5 |
| **BR-13** | Rate limit API chung: **1000** req / **15 phút**; auth **80**; AI **150**. | `app.ts` |
| **BR-14** | Payload JSON tối đa **10 MB**. | `express.json({ limit: "10mb" })` |
| **BR-15** | Khách VNPay đã `paid` không tự hủy tại trạng thái chờ xác nhận (theo FEAT-06). | `COMMITMENT_STEP3` |

---

## 5. Từ điển dữ liệu (Data Dictionary)

### 5.1. Bảng `user`

| Cột | Kiểu | Ràng buộc | Mô tả |
| --- | --- | --- | --- |
| `user_id` | TEXT | PK | Định danh người dùng |
| `email` | TEXT | UNIQUE, NOT NULL | Email đăng nhập |
| `password` | TEXT | NOT NULL | Băm bcrypt |
| `role` | TEXT | NOT NULL, default `user` | `user` \| `admin` \| `shipper` |
| `is_verified` | BOOLEAN | default false | Đã xác minh OTP |
| `is_active` | BOOLEAN | default true | Khóa tài khoản |

### 5.2. Bảng `variant_size` (tồn kho biến thể)

| Cột | Kiểu | Ràng buộc | Mô tả |
| --- | --- | --- | --- |
| `variant_size_id` | TEXT | PK | |
| `variant_id` | TEXT | FK → `variant` | Biến thể màu |
| `size_id` | TEXT | FK → `size` | Kích thước |
| `quantity` | INTEGER | NOT NULL, ≥ 0 | Số lượng tồn |
| *(unique)* | | `(variant_id, size_id)` | Một size / biến thể |

### 5.3. Bảng `cart` / `cart_item`

| Bảng | Cột quan trọng | Mô tả |
| --- | --- | --- |
| `cart` | `user_id` UNIQUE | Một giỏ / user |
| `cart_item` | `variant_id`, `size_id`, `quantity` | Dòng giỏ theo biến thể + size |

### 5.4. Bảng `order`

| Cột | Kiểu | Mô tả |
| --- | --- | --- |
| `order_id` | TEXT PK | |
| `code` | TEXT UNIQUE | Mã đơn hiển thị |
| `user_id` | TEXT FK | Khách đặt |
| `status` | TEXT | `pending`, `confirmed`, … `refunded` — khớp `ORDER_STATUS` |
| `payment_method` | TEXT | `cod` \| `vnpay` |
| `payment_status` | TEXT | `unpaid`, `paid`, `failed`, `refunded`, … |
| `shipping_status` | TEXT | `pending`, `packing`, `shipping`, … |
| `inventory_deducted` | BOOLEAN | Đã trừ kho khi đặt |
| `sub_total`, `shipping_fee`, `discount`, `total_after_discount_and_shipping` | DECIMAL(12,0) | Tiền VND |
| `shipper_id` | TEXT (bổ sung qua migration) | Shipper được phân công |

### 5.5. Bảng `order_item`

| Cột | Mô tả |
| --- | --- |
| `variant_id`, `size_id` | Biến thể đã mua |
| `quantity`, `price` | Số lượng và đơn giá tại thời điểm đặt |
| `product_name`, `image` | Snapshot hiển thị |

### 5.6. Bảng `otp`

| Cột | Mô tả |
| --- | --- |
| `code` | 6 chữ số |
| `type` | `verify` \| `reset` |
| `expires_at` | Hết hạn |
| `is_used` | Đã sử dụng |

### 5.7. Bảng `session`

| Cột | Mô tả |
| --- | --- |
| `refresh_token` | UNIQUE |
| `expires_at` | Hết hạn refresh token |

---

## 6. Yêu cầu phi chức năng định lượng (NFR)

| Mã | Yêu cầu | Ngưỡng | Cách đo / tham chiếu |
| --- | --- | --- | --- |
| **NFR-01** | Thời gian phản hồi API giỏ hàng & xem trước đơn (server-side) | **≤ 300 ms** | KPI-01, log Morgan |
| **NFR-02** | Thời gian phản hồi API tạo đơn COD/VNPay (server-side) | **≤ 1 s** | KPI-01 |
| **NFR-03** | Một lượt checkout (1 phương thức thanh toán) tổng thời gian server | **≤ 2 s** | KPI-01 |
| **NFR-04** | Kiểm soát tồn kho khi ≥ **10** request đồng thời trên cùng biến thể thiếu hàng | **100%** chặn vượt tồn, **0** bản ghi âm | KPI-02 |
| **NFR-05** | Độ phủ dòng lệnh kiểm thử tự động | **≥ 70%** | KPI-03, Vitest coverage |
| **NFR-06** | ESLint + TypeScript build | **0** lỗi trên CI | KPI-03, `.github/workflows` |
| **NFR-07** | Rate limit API auth | **≤ 80** request / **15 phút** / IP | `app.ts` `authLimiter` |
| **NFR-08** | Hoàn thành tác vụ UAT không hỗ trợ | **≥ 90%** người tham gia | KPI-05 |
| **NFR-09** | Điểm khả dụng SUS | **≥ 80 / 100** | KPI-05 |

---

## 7. Sơ đồ thiết kế (Mermaid)

### 7.1. Use Case Diagram

```mermaid
flowchart LR
  subgraph Actors
    C((Customer))
    A((Admin))
    S((Shipper))
    V((VNPay))
  end
  subgraph FashionStore
    UC1[Đăng ký / OTP / Đăng nhập]
    UC2[Duyệt & mua sản phẩm]
    UC3[Giỏ hàng & đặt hàng]
    UC4[Quản lý catalog]
    UC5[Đơn hàng & shipper]
    UC6[Hủy đơn & hoàn kho]
    UC7[Thanh toán VNPay]
    UC8[Đánh giá & AI]
  end
  C --> UC1
  C --> UC2
  C --> UC3
  C --> UC6
  C --> UC8
  A --> UC4
  A --> UC5
  A --> UC6
  S --> UC5
  V --> UC7
  UC3 --> UC7
```

### 7.2. System Context (Context Diagram)

```mermaid
flowchart TB
  Customer[Người mua hàng]
  Admin[Quản trị viên]
  Shipper[Nhân viên giao hàng]
  subgraph System[FashionStore]
    FE[React SPA]
    BE[Express REST API]
    DB[(PostgreSQL)]
  end
  VNPay[Cổng VNPay]
  Cloudinary[Cloudinary]
  SMTP[SMTP Email]
  Gemini[Google Gemini API]

  Customer --> FE
  Admin --> FE
  Shipper --> FE
  FE <-->|HTTPS JSON| BE
  BE --> DB
  BE --> VNPay
  BE --> Cloudinary
  BE --> SMTP
  BE --> Gemini
  VNPay -.->|IPN / Return URL| BE
```

### 7.3. Component Diagram (tầng ứng dụng)

```mermaid
flowchart TB
  subgraph Frontend
    Pages[Pages / Layouts]
    Hooks[Hooks & Context Auth]
    ApiClient[Axios API Client]
  end
  subgraph Backend
    Routes[Routes / Controllers]
    Services[Services nghiệp vụ]
    Domain[Domain rules transitions]
    Repo[Repositories + MyBatis XML]
  end
  DB[(PostgreSQL)]

  Pages --> Hooks --> ApiClient
  ApiClient -->|REST| Routes
  Routes --> Services
  Services --> Domain
  Services --> Repo --> DB
```

### 7.4. ERD (rút gọn lõi nghiệp vụ)

```mermaid
erDiagram
  user ||--o{ address : has
  user ||--o| cart : owns
  cart ||--o{ cart_item : contains
  product ||--o{ variant : has
  variant ||--o{ variant_size : stock
  size ||--o{ variant_size : ""
  user ||--o{ order : places
  order ||--o{ order_item : contains
  order ||--o{ order_status_history : logs
  variant ||--o{ order_item : ""
  size ||--o{ order_item : ""
  coupon ||--o{ order : may_apply

  user {
    text user_id PK
    text email UK
    text role
    boolean is_verified
  }
  variant_size {
    text variant_id FK
    text size_id FK
    int quantity
  }
  order {
    text order_id PK
    text code UK
    text status
    text payment_status
    boolean inventory_deducted
  }
```

### 7.5. Sequence — Đăng ký & xác minh OTP

```mermaid
sequenceDiagram
  actor U as Khách
  participant FE as React
  participant API as AuthController
  participant S as AuthService
  participant DB as PostgreSQL
  participant Mail as SMTP

  U->>FE: Nhập đăng ký
  FE->>API: POST /api/auth/register
  API->>S: validate(registerSchema)
  S->>DB: INSERT user is_verified=false
  S->>DB: INSERT otp expires +15m
  S->>Mail: sendOtpEmail
  API-->>FE: 201 Created
  U->>FE: Nhập OTP
  FE->>API: POST /api/auth/verify-otp
  S->>DB: verify OTP & mark used
  S->>DB: UPDATE is_verified=true
  API-->>FE: 200 OK
```

### 7.6. Sequence — Đăng nhập

```mermaid
sequenceDiagram
  actor U as Người dùng
  participant FE as React
  participant API as AuthController
  participant S as AuthService
  participant DB as PostgreSQL

  U->>FE: Email + mật khẩu
  FE->>API: POST /api/auth/login
  API->>S: loginSchema
  S->>DB: findByEmail + bcrypt compare
  alt chưa is_verified
    S-->>API: 403 EMAIL_NOT_VERIFIED
  else hợp lệ
    S->>S: generateAccessToken 15m
    S->>DB: INSERT session refresh
    API-->>FE: 200 + accessToken + Set-Cookie refresh
  end
```

### 7.7. Sequence — Đặt hàng trực tuyến (COD / VNPay)

```mermaid
sequenceDiagram
  actor U as Customer
  participant FE as React
  participant API as OrderController
  participant OS as OrderService
  participant DB as PostgreSQL
  participant Pay as PaymentService

  U->>FE: Checkout (địa chỉ, coupon, COD hoặc VNPay)
  FE->>API: POST /api/orders
  API->>OS: createOrder()
  OS->>DB: BEGIN
  OS->>DB: Kiểm tra tồn từng mục giỏ
  alt Không đủ tồn kho
    OS-->>API: 400 Bad Request
    API-->>FE: Thông báo thiếu hàng
  else Đủ tồn kho
    OS->>DB: INSERT order và order_item
    OS->>DB: INSERT order_status_history (pending)
    OS->>DB: Trừ quantity trên variant_size
    OS->>DB: Xóa cart_item đã chọn
    OS->>DB: inventory_deducted = true
    opt Phương thức VNPay
      OS->>Pay: createPendingVnpayTransactionInTx
    end
    OS->>DB: COMMIT
    alt Phương thức VNPay
      API-->>FE: order + paymentUrl
    else Phương thức COD
      API-->>FE: HTTP 201 Created + order
    end
  end
```

### 7.8. State Diagram — Vòng đời trạng thái đơn (rút gọn)

```mermaid
stateDiagram-v2
  [*] --> pending: Đặt hàng
  pending --> confirmed: Admin xác nhận
  pending --> cancelled: Hủy
  confirmed --> preparing: Chuẩn bị
  preparing --> awaiting_shipper: Phân công
  awaiting_shipper --> picked_up: Shipper nhận
  picked_up --> delivering: Đang giao
  delivering --> delivered: Giao xong
  delivering --> delivery_failed: Giao lỗi
  delivery_failed --> awaiting_retry: Chờ giao lại
  delivered --> refunded: Hoàn tiền (ghi nhận)
  confirmed --> cancelled: Hủy (rule)
  confirmed --> refunded: Hoàn tiền
```

### 7.9. Deployment Diagram

```mermaid
flowchart LR
  subgraph Client
    Browser[Trình duyệt]
  end
  subgraph Hosting
    CDN[Static host / Nginx]
    Node[Node.js Express]
  end
  subgraph Data
    PG[(PostgreSQL)]
  end
  subgraph External
    VNPay[VNPay Sandbox/Prod]
  end

  Browser --> CDN
  Browser -->|API VITE_API_URL| Node
  Node --> PG
  Node --> VNPay
```

---

## 8. Lý do chọn kiến trúc & công nghệ (tóm tắt)

| Quyết định | Lý do | Phương án đã cân nhắc |
| --- | --- | --- |
| React + Vite + TS | Hệ sinh thái phong phú, build nhanh, phù hợp SPA TMĐT | CRA, Next.js (dư SSR cho scope) |
| Express + TS | REST đơn giản, dễ kiểm thử Supertest | NestJS (nặng hơn cho 1 SV) |
| PostgreSQL + MyBatis XML | Transaction tồn kho/đơn rõ ràng, SQL tối ưu KPI-02 | Prisma ORM (khó kiểm soát SQL phức tạp) |
| JWT + refresh cookie | Stateless API + thu hồi phiên | Session server-side thuần |
| Zod validation | Thống nhất lỗi đầu vào với TypeScript | Joi |

---

## 9. Truy vết yêu cầu (RTM rút gọn)

| Nhóm phạm vi (SCOPE) | Use Case | Module / thư mục |
| --- | --- | --- |
| Quản lý tài khoản | UC-AUTH-* | `src/service/auth.service.ts`, `dto/auth` |
| Sản phẩm & tồn kho | UC-PROD-* | `product`, `variant`, `variant_size` |
| Giỏ & đặt hàng | UC-CART-01, UC-ORD-01 | `cart`, `order.service.ts` |
| Đơn & giao hàng | UC-ORD-02, UC-SHIP-01 | `order`, `order-status-transitions` |
| Hủy & hoàn trả | UC-ORD-03 | `cancel_request`, restore inventory |
| Thanh toán | UC-PAY-01 | `payment` / VNPay |
| Bổ trợ | UC-REV-01, UC-AI-01 | `review`, `gemini` |