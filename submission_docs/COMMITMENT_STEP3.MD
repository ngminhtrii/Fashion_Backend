# BẢN CAM KẾT SẢN PHẨM CUỐI CÙNG VÀ BỘ CHỈ SỐ ĐÁNH GIÁ (BƯỚC 3)

- **Tên đề tài chính thức:** **Xây dựng Website cửa hàng thời trang nam** (Tên ứng dụng: **FashionStore**)
- **Bộ môn:** Công nghệ Phần mềm — Khoa Công nghệ Thông tin
- **Giảng viên hướng dẫn:** **ThS. Nguyễn Minh Đạo**
- **Nhóm sinh viên thực hiện:**
  1. **Nguyễn Minh Trí** — MSSV: `21110858` — Vai trò: Full-stack Developer — Cam kết đóng góp: **100%**
- **Thời điểm chốt cam kết:** Mốc 50% thời gian thực hiện đồ án (Hạn nộp Bước 3: **23/11/2026**).

---

## 1. BỐI CẢNH VÀ MỤC TIÊU ĐỀ TÀI

### 1.1. Bối cảnh thực tế

Cùng với sự phát triển của thương mại điện tử, nhu cầu mua sắm quần áo trực tuyến ngày càng phổ biến, tạo điều kiện cho các cửa hàng thời trang nam mở rộng hoạt động kinh doanh trên môi trường Internet. Tuy nhiên, đối với các cửa hàng có quy mô nhỏ và vừa, việc quản lý hoạt động bán hàng vẫn còn gặp nhiều khó khăn:

- Các sản phẩm thời trang thường có nhiều lựa chọn về màu sắc và kích thước, khiến việc quản lý số lượng tồn kho chưa chính xác. Khi có nhiều khách hàng đặt mua cùng một sản phẩm, cửa hàng có thể gặp tình trạng xác nhận đơn hàng vượt quá số lượng hàng thực tế.
- Quá trình xử lý đơn hàng từ khi khách hàng đặt mua, xác nhận đơn, phân công giao hàng đến khi hoàn tất còn thiếu sự liên kết, gây khó khăn cho cửa hàng trong việc quản lý và khách hàng trong việc theo dõi tình trạng đơn hàng.
- Việc quản lý các hình thức thanh toán, đặc biệt là thanh toán trực tuyến và thanh toán khi nhận hàng, đòi hỏi cửa hàng phải kiểm soát chặt chẽ trạng thái thanh toán và đơn hàng để hạn chế sai sót.
- Khi phát sinh đơn hàng bị hủy, cửa hàng cần xử lý các vấn đề liên quan đến hoàn trả số lượng hàng tồn kho, mã giảm giá và cập nhật thông tin thanh toán, khiến quá trình quản lý trở nên phức tạp hơn.

### 1.2. Mục tiêu sản phẩm FashionStore

Xây dựng website thương mại điện tử chuyên biệt cho cửa hàng thời trang nam, hỗ trợ toàn bộ quy trình mua sắm từ giới thiệu sản phẩm, quản lý tồn kho, đặt hàng, thanh toán đến phân công giao hàng, theo dõi đơn hàng và xử lý hủy đơn. Hệ thống hướng đến việc đơn giản hóa hoạt động quản lý kinh doanh và mang lại trải nghiệm mua sắm thuận tiện cho khách hàng.

---

## 2. PHẠM VI CAM KẾT HOÀN THÀNH (IN-SCOPE & OUT-OF-SCOPE)

### 2.1. Phạm vi thực hiện cam kết (In-Scope — 6 Phân hệ kỹ thuật)

Sinh viên cam kết hoàn thành $100$ các phân hệ kỹ thuật cốt lõi và tích hợp hoạt động ổn định trên môi trường Staging/Production:

1. **Kiến trúc & Nền tảng hệ thống (FEAT-01)**:
   - Backend Express viết bằng TypeScript, cấu hình theo từng môi trường và kiểm tra dữ liệu đầu vào bằng Zod trước khi xử lý nghiệp vụ.
   - Dữ liệu lưu trên PostgreSQL, các API được giới hạn tần suất truy cập và bảo vệ ở tầng HTTP.
   - Website dùng React và Vite, gọi chức năng của hệ thống qua REST API.
2. **Quản lý Tài khoản & Phân quyền (FEAT-02)**:
   - Đăng nhập cấp access token JWT, phiên đăng nhập được ghi nhận và thu hồi khi đăng xuất.
   - Phân quyền ba vai trò Customer, Admin và Shipper, tài khoản chưa xác minh không được đăng nhập.
3. **Quản lý Danh mục, Sản phẩm & Tồn kho biến thể (FEAT-03)**:
   - Quản trị sản phẩm, biến thể theo màu sắc và kích thước, thương hiệu, danh mục và mã giảm giá.
   - Theo dõi số lượng tồn kho theo từng cặp kích thước–màu sắc, trang danh sách và chi tiết sản phẩm cho khách hàng.
   - Bảng thống lê doanh thu và đơn hàng phục vụ quản trị cửa hàng.
4. **Giỏ hàng, Đặt hàng & Thanh toán (FEAT-04)**:
   - Giỏ hàng theo biến thể, áp dụng mã giảm giá và đặt hàng bằng COD hoặc VNPay.
   - Kiểm tra tồn kho và trừ kho khi tạo đơn hợp lệ, tránh bán vượt số lượng thực tế.
5. **Vòng đời đơn hàng đa vai trò (FEAT-05)**:
   - Admin xác nhận đơn và phân công shipper, shipper cập nhật trạng thái giao hàng và đưa hàng đến tay khách hàng.
   - Khách hàng theo dõi lịch sử trạng thái đơn hàng trên hệ thống.
   - Chỉ cho phép chuyển trạng thái theo quy tắc nghiệp vụ đã định, không cập nhật trái luồng xử lý.
6. **Hủy đơn, Hoàn kho & Ghi nhận hoàn tiền (FEAT-06)**:
   - Khách hủy ngay đơn đang chờ xác nhận, đơn VNPay đã thanh toán không tự hủy tại bước này.
   - Với đơn đã xác nhận hoặc đang chuẩn bị hàng, khách gửi yêu cầu hủy, Admin duyệt hoặc từ chối.
   - Khi hủy thành công, hệ thống hoàn tồn kho theo biến thể và hoàn lượt sử dụng mã giảm giá nếu có.
   - Đơn VNPay đã thanh toán được ghi nhận trạng thái hoàn tiền kèm lịch sử trên hệ thống, việc chuyển tiền thật về khách thực hiện ngoài hệ thống.

### 2.2. Phạm vi không thực hiện (Out-of-Scope — Tránh dàn trải)

Để tập trung vào độ ổn định, chất lượng mã nguồn và tính toàn vẹn của nghiệp vụ bán hàng thời trang nam, sinh viên thống nhất không thực hiện các hạng mục sau:

- Không gọi API hoàn tiền tự động của cổng VNPay, tập trung ghi nhận hoàn tiền nội bộ và đối soát chuyển khoản ngoài hệ thống.
- Không xây dựng ứng dụng di động native (iOS/Android), tập trung website trên trình duyệt.
- Không xây dựng sàn đa người bán, mô hình một cửa hàng FashionStore tập trung.
- Không tích hợp cổng thanh toán thẻ quốc tế (Stripe, PayPal), tập trung hoàn thiện COD và VNPay.
- Không tích hợp API hãng vận chuyển (GHN, GHTK), shipper cập nhật trạng thái giao hàng trên hệ thống.

---

## 3. BỘ 5 CHỈ SỐ ĐỊNH LƯỢNG ĐÁNH GIÁ CHẤT LƯỢNG HỆ THỐNG

Theo tiêu chuẩn đánh giá TC1 (mức 5) và TC2.2, sinh viên cam kết hoàn thành và kiểm chứng năm chỉ số KPI (Key Performance Indicator — chỉ số đánh giá) dưới đây, từ Bước 3 đến khi bảo vệ trước Hội đồng.

**Quy ước đo:** KPI-01 lấy thời gian phản hồi trên máy chủ, từ lúc Express nhận yêu cầu đến lúc gửi phản hồi. Không tính thời gian người dùng và không đo từ trình duyệt. Một lượt COD gồm thêm giỏ, xem trước đơn và tạo đơn COD. Một lượt VNPay gồm thêm giỏ, xem trước đơn và tạo đơn VNPay. KPI-05 đo người dùng tự thực hiện tác vụ, không nhận hướng dẫn hoặc hỗ trợ trong quá trình thao tác; sau khi hoàn thành tác vụ, người tham gia làm khảo sát SUS.

| Mã KPI     | Tên chỉ số định lượng                                                                      | Mô tả chi tiết và cách đo lường                                                                                                                                                                                                                                                            | Ngưỡng cam kết                                                                                                                                                                                                                                                                                  | Phương pháp và bằng chứng kiểm chứng                                                                             |
| ---------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| **KPI-01** | **Hiệu năng và thời gian phản hồi hệ thống** (API Response Time and Performance) | Tốc độ đáp ứng của các API nghiệp vụ trọng yếu (thêm vào giỏ, xem trước đơn, tạo đơn COD, tạo đơn VNPay) khi đo trên máy chủ, với giỏ một biến thể và server đã chạy sẵn. Không tính thời gian người dùng đọc màn hình, nhập liệu hay chờ trên cổng VNPay. | • Thời gian phản hồi của API giỏ hàng và xem trước đơn: $\le 300\text{ ms}$. • Thời gian phản hồi của API tạo đơn COD hoặc VNPay: $\le 1\text{ s}$. • Tổng thời gian máy chủ cho một lượt quy trình, một phương thức thanh toán: $\le 2\text{ s}$. | Nhật ký response-time của Morgan trên Express khi chạy quy trình trên Staging, đối chiếu mã đơn trong PostgreSQL. |
| **KPI-02** | **Độ chính xác trong quản lý tồn kho** (Inventory Integrity and Concurrency Control)       | Đánh giá việc kiểm soát số lượng theo từng biến thể màu sắc và kích thước khi nhiều yêu cầu đặt cùng một biến thể trong lúc tồn không đủ.                                                                                                                                                  | • Số yêu cầu gửi đồng thời: **≥ 10**. • Tỷ lệ ngăn đơn vượt tồn: **100%**. • Số bản ghi tồn kho âm: **0**.                                                                                                                                                                                      | Script gửi yêu cầu đồng thời, truy vấn PostgreSQL trước và sau kiểm thử, nhật ký giao dịch đặt hàng.             |
| **KPI-03** | **Chất lượng mã nguồn và kiểm thử tự động** (Code Quality and Test Coverage)               | Đánh giá mức độ các chức năng nghiệp vụ chính được kiểm thử, mã nguồn vượt qua kiểm tra lỗi và thông tin cấu hình không bị đưa vào mã nguồn.                                                                                                                                               | • Độ phủ dòng lệnh: **≥ 70%**. • ESLint và TypeScript Compiler: **0** lỗi. • Khóa JWT (JSON Web Token), thông tin VNPay và mật khẩu cơ sở dữ liệu trong mã nguồn: **0**. • Tỷ lệ kiểm thử tự động thành công: **100%**.                                                                         | Báo cáo độ phủ kiểm thử (Coverage Report), kết quả ESLint và kết quả quét mã nguồn để phát hiện khóa bí mật.     |
| **KPI-04** | **Độ chính xác trong xử lý hủy đơn và hoàn trả** (Order Cancellation and Refund Handling)  | Đánh giá hủy đơn đúng quy tắc, hoàn tồn kho đúng biến thể, hoàn lượt dùng mã giảm giá và ghi nhận hoàn tiền với đơn VNPay đã thanh toán. Hệ thống chỉ lưu trạng thái và lịch sử hoàn tiền, việc chuyển tiền về khách thực hiện ngoài hệ thống, không gọi hoàn tiền tự động qua cổng VNPay. | • Số kịch bản: **≥ 10**, gồm hủy đơn chờ xác nhận, duyệt hủy, từ chối hủy, đơn COD và đơn VNPay đã thanh toán. • Tỷ lệ hoàn kho đúng khi hủy thành công: **100%**. • Tồn kho âm hoặc lệch sau hủy: **0**. • Tỷ lệ ghi nhận hoàn tiền đúng với đơn VNPay đã thanh toán được duyệt hủy: **100%**. | Đối chiếu tồn kho, lượt mã giảm giá và lịch sử thanh toán trên cơ sở dữ liệu trước và sau mỗi kịch bản.          |
| **KPI-05** | **Khả năng sử dụng và mức độ hoàn thành nghiệp vụ** (System Usability and Task Completion) | Đánh giá khả năng người dùng tự thực hiện các nghiệp vụ chính trên website mà không nhận được sự hướng dẫn hoặc hỗ trợ trong quá trình thao tác. Các nghiệp vụ kiểm thử bao gồm đặt hàng, theo dõi đơn hàng, quản trị đơn hàng, cập nhật trạng thái giao hàng và hủy hoặc duyệt hủy đơn hàng. Sau khi hoàn thành các tác vụ, người tham gia thực hiện khảo sát SUS (System Usability Scale) để đánh giá mức độ dễ sử dụng của website. | • Số người tham gia kiểm thử: **≥ 10**. • Tỷ lệ hoàn thành thành công các tác vụ không có sự hỗ trợ: **≥ 90%**. • Điểm SUS: **≥ 80/100**. | Danh sách tác vụ kiểm thử UAT (User Acceptance Testing), biên bản quan sát và ghi nhận kết quả hoàn thành từng tác vụ, phiếu khảo sát SUS của từng người tham gia. |

---

## 4. CAM KẾT MÔI TRƯỜNG TRIỂN KHAI VÀ HÌNH THỨC NGHIỆM THU

1. **Môi trường vận hành:**
   - Sản phẩm cam kết triển khai **Staging công khai** (hoặc Production) truy cập qua Internet, PostgreSQL và biến môi trường (JWT, VNPay sandbox, SMTP OTP) cấu hình đầy đủ.
   - Sẵn sàng cung cấp tài khoản mẫu **Customer**, **Admin**, **Shipper** để Hội đồng và GVHD thao tác trực tiếp.
2. **Kịch bản Demo trực tiếp:**
   - Demo **End-to-End** trên **5 chức năng cốt lõi:** Đăng nhập (đã xác minh OTP) $\to$ Duyệt sản phẩm/biến thể $\to$ Giỏ hàng & mã giảm giá $\to$ Đặt hàng **COD/VNPay** $\to$ Admin xác nhận & phân công shipper $\to$ Shipper cập nhật giao hàng $\to$ Khách theo dõi đơn hàng $\to$ Hủy/duyệt hủy (minh họa) $\to$ Kiểm tra hoàn kho và ghi nhận hoàn tiền (VNPay).
   - Cam kết **$0$** lỗi chặn (Blocker/Crash) trong luồng demo chính khi bảo vệ.

---

## 5. CAM KẾT ĐÓNG GÓP VÀ TRÁCH NHIỆM THÀNH VIÊN

- Sinh viên **Nguyễn Minh Trí** cam kết đóng góp **$100$** phân tích, thiết kế, lập trình Full-stack, kiểm thử, triển khai Staging và tài liệu đồ án (SRS/SDD, kế hoạch kiểm thử, biên bản UAT theo KPI).
- Trách nhiệm chính: **FEAT-01 đến FEAT-06** (mục 2.1) và đối soát **5 KPI** (mục 3).
- Kết quả được minh chứng bằng mã nguồn, kiểm thử Vitest và lịch sử commit repository.

---

## 6. XÁC NHẬN VÀ KÝ DUYỆT BẢN CAM KẾT

_TP. Hồ Chí Minh, ngày ...... tháng 11 năm 2026_

| Sinh viên thực hiện                  | Giảng viên hướng dẫn                     |
| :----------------------------------: | :---------------------------------------:|
| _(Ký và ghi rõ họ tên)_              | _(Ký và ghi rõ họ tên)_                  |
| <br><br><br><br>**Nguyễn Minh Trí**  | <br><br><br><br>**ThS. Nguyễn Minh Đạo** |