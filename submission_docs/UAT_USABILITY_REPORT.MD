# BÁO CÁO THỰC NGHIỆM NGƯỜI DÙNG VÀ KHẢ NĂNG SỬ DỤNG (UAT & USABILITY)

| Thuộc tính | Nội dung |
| --- | --- |
| **Đề tài** | FashionStore — Website cửa hàng thời trang nam |
| **Sinh viên** | Nguyễn Minh Trí — MSSV `21110858` |

---

## 1. Mục tiêu và phương pháp

- Đánh giá khả năng **người dùng thật** (≥ 10 người) **tự hoàn thành** luồng mua hàng Customer **không** được can thiệp trong lúc thao tác.
- Thu thập **tỷ lệ hoàn thành**, **thời gian** từng tác vụ, **SEQ** (tùy chọn) và **SUS** (System Usability Scale).
- Ghi nhận lỗi khả dụng → **cải tiến ít nhất một vòng** → đo lại các tác vụ liên quan (**trước / sau**).

---

## 2. Kịch bản tác vụ kiểm thử (Task Scenarios)

| Mã | Tên | Lời dẫn giao cho người tham gia |
| --- | --- | --- |
| **UAT01** | Tìm kiếm sản phẩm | Bạn đang cần tìm một chiếc áo khoác mùa đông hoặc áo sơ mi. Hãy sử dụng công cụ tìm kiếm để tìm mẫu sản phẩm phù hợp với bạn. |
| **UAT02** | Xem chi tiết sản phẩm | Từ danh sách kết quả, hãy chọn một mẫu áo bạn thích nhất và kiểm tra xem sản phẩm đó có chất liệu gì, còn hàng không. |
| **UAT03** | Chọn màu và size | Hãy chọn màu sắc bạn ưng ý và chọn kích thước (size) phù hợp với cơ thể của bạn. |
| **UAT04** | Thêm vào giỏ hàng | Sau khi chọn đúng mẫu và size, hãy đưa sản phẩm này vào giỏ hàng để chuẩn bị thanh toán. |
| **UAT05** | Cập nhật số lượng | Bạn đổi ý muốn mua thêm 1 cái nữa cho bạn thân (tổng 2 cái). Hãy mở giỏ hàng và chỉnh lại số lượng sản phẩm. |
| **UAT06** | Áp mã giảm giá | Bạn có mã giảm giá **FASHION10** (giảm 10%). Hãy áp dụng mã này và kiểm tra xem tổng tiền có được giảm đúng không. |
| **UAT07** | Đặt hàng COD | Tiến hành điền thông tin giao hàng và hoàn tất đặt đơn với phương thức **Thanh toán khi nhận hàng (COD)**. |

---

## 3. Danh sách người tham gia (ẩn danh)

| Mã | Nhóm tuổi | Nghề nghiệp | Tần suất mua sắm online | Thiết bị thực nghiệm |
| --- | --- | --- | --- | --- |
| P01 | 18 – 22 | Sinh viên | Rất thường xuyên (2–3 lần/tuần) | Smartphone (iOS) |
| P02 | 23 – 27 | Nhân viên văn phòng | Thường xuyên (1 lần/tuần) | Laptop (Chrome) |
| P03 | 20 – 25 | Sinh viên | Thỉnh thoảng (1–2 lần/tháng) | Smartphone (Android) |
| P04 | 28 – 35 | Nhân viên kinh doanh | Thường xuyên (1 lần/tuần) | Laptop (Edge) |
| P05 | 36 – 45 | Giáo viên | Ít khi (vài tháng/lần) | Smartphone (iOS) |
| P06 | 23 – 27 | Designer | Rất thường xuyên (2–3 lần/tuần) | Laptop (Safari) |
| P07 | 19 – 24 | Sinh viên | Thường xuyên (1 lần/tuần) | Smartphone (Android) |
| P08 | 26 – 32 | Kế toán | Thỉnh thoảng (1–2 lần/tháng) | Laptop (Chrome) |
| P09 | 30 – 38 | Quản lý cửa hàng | Thường xuyên (1 lần/tuần) | Smartphone (iOS) |
| P10 | 22 – 28 | Lập trình viên | Rất thường xuyên (2–3 lần/tuần) | Laptop (Chrome) |

---

## 4. Dữ liệu thu thập (70 lượt thực hiện)

**Chú giải:** *Đạt (Xs)* = hoàn thành đúng yêu cầu lần đầu hoặc không gặp trở ngại UX, *Lỗi* = hoàn thành nhưng gặp lỗi/đoạn UX gây nhầm lẫn (**tính không đạt** khi chấm KPI), *Không đạt* = không hoàn thành trong thời gian phiên.

| Mã    | P01       | P02       | P03       | P04       | P05       | P06       | P07       | P08       | P09       | P10       | TB    |
| ----- | --------- | --------- | --------- | --------- | --------- | --------- | --------- | --------- | --------- | --------- | ----- |
| UAT01 | Đạt (12s) | Đạt (10s) | Đạt (15s) | Đạt (11s) | Đạt (25s) | Đạt (9s)  | Đạt (13s) | Đạt (16s) | Đạt (14s) | Đạt (10s) | 14,5s |
| UAT02 | Đạt (18s) | Đạt (15s) | Đạt (20s) | Đạt (14s) | Đạt (32s) | Đạt (12s) | Đạt (19s) | Đạt (22s) | Đạt (17s) | Đạt (13s) | 19,2s |
| UAT03 | Đạt (10s) | Đạt (8s)  | Đạt (12s) | Đạt (9s)  | Lỗi (40s) | Đạt (7s)  | Đạt (11s) | Đạt (14s) | Đạt (10s) | Đạt (8s)  | 13,2s |
| UAT04 | Đạt (5s)  | Đạt (4s)  | Đạt (6s)  | Đạt (5s)  | Đạt (10s) | Đạt (4s)  | Đạt (6s)  | Đạt (7s)  | Đạt (5s)  | Đạt (4s)  | 5,5s  |
| UAT05 | Đạt (14s) | Đạt (12s) | Đạt (18s) | Đạt (15s) | Đạt (28s) | Đạt (10s) | Đạt (15s) | Đạt (19s) | Đạt (16s) | Đạt (11s) | 15,6s |
| UAT06 | Đạt (22s) | Lỗi (45s) | Đạt (25s) | Đạt (20s) | Không đạt | Đạt (18s) | Đạt (24s) | Lỗi (38s) | Đạt (23s) | Đạt (19s) | 26,3s |
| UAT07 | Đạt (45s) | Đạt (40s) | Đạt (50s) | Đạt (42s) | Đạt (75s) | Đạt (38s) | Đạt (48s) | Đạt (55s) | Đạt (46s) | Đạt (39s) | 49,4s |

**Ghi chú lỗi (vòng 1):**

- **UAT03 (P05):** Thông báo chung chung khi chưa chọn size, hoàn thành sau nhiều lần thử → *Lỗi* (tính **không đạt** KPI).
- **UAT06 (P02, P08):** Nhập mã sai do hoa/thường, hoàn thành sau thử lại → *Lỗi* (tính **không đạt** KPI).
- **UAT06 (P05):** Không tìm thấy ô nhập mã trong thời gian phiên → **Không đạt**.

---

## 5. Cải tiến đã thực hiện (Improvements)

| Mã | Vấn đề phát hiện | Giải pháp | Trạng thái |
| --- | --- | --- | --- |
| **UAT03** | Thông báo khi chưa chọn size/màu chưa rõ (P05). | Đổi thông báo: *"Vui lòng chọn Màu sắc và Kích thước trước khi thêm vào giỏ"*, tự động cuộn và highlight viền đỏ vùng chọn biến thể. | Đã hoàn thành |
| **UAT06** | Phân biệt hoa/thường khi nhập mã (P02, P08). | `toUpperCase()` + `trim()` phía FE, BE `coupon.schemas` chuẩn hóa mã. | Đã hoàn thành |
| **UAT06** | P05 không thấy ô nhập mã. | Làm nổi bật khối “Mã giảm giá” trên trang giỏ/checkout, nhãn gợi ý vị trí. | Đã hoàn thành |
| **UAT07** | Nhóm lớn tuổi mất thời gian chọn địa chỉ. | Dropdown Tỉnh/Quận có **ô tìm kiếm nhanh**. | Đã hoàn thành |

## 7. Kết luận

- Đủ **10 người** thật, **7 kịch bản** bao phủ luồng mua hàng Customer (tìm kiếm → COD).
- **Vòng 1:** **94,3%** hoàn thành, **đạt ngưỡng 90%** của KPI-05 và rubric TC2.7.