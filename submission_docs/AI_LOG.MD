# NHẬT KÝ SỬ DỤNG CÔNG CỤ AI

| Thuộc tính | Nội dung |
| --- | --- |
| **Đề tài** | FashionStore — Website cửa hàng thời trang nam |
| **Sinh viên** | Nguyễn Minh Trí — MSSV `21110858` |

---

## 2. Bảng prompt chính (39 mục)

| STT | Nội dung trao đổi / Prompt sử dụng AI | Mục đích và kết quả tham khảo |
| ---: | --- | --- |
| 1 | Hãy đề xuất bộ test case cho chức năng phân quyền, tập trung vào việc ngăn người dùng truy cập trái phép vào chức năng của vai trò khác. | Dùng làm cơ sở tự xây dựng và thực hiện kiểm thử phân quyền. |
| 2 | Tôi muốn xây dựng chức năng phân công đơn hàng cho Shipper. Hãy phân tích quy trình Admin lựa chọn nhân viên giao hàng và cách Shipper tiếp nhận đơn được phân công. | Làm rõ luồng phân công và tiếp nhận đơn giao. |
| 3 | Hãy đề xuất cách kiểm thử tính nhất quán dữ liệu giữa đơn hàng, tồn kho, mã giảm giá và giao dịch thanh toán. | Lập định hướng kiểm thử dữ liệu liên quan giữa nhiều nghiệp vụ. |
| 4 | Tôi muốn tích hợp thanh toán VNPay vào website. Hãy phân tích các bước cần thực hiện từ lúc tạo yêu cầu thanh toán đến khi nhận được kết quả giao dịch. | Nắm luồng thanh toán để tự thiết kế các bước xử lý. |
| 5 | Hãy tư vấn cách xử lý giỏ hàng khi một sản phẩm có nhiều biến thể. Làm thế nào để phân biệt hai sản phẩm cùng mẫu nhưng khác màu sắc hoặc kích thước? | Xác định cách nhận diện từng biến thể trong giỏ hàng. |
| 6 | Hãy tư vấn quy trình đăng nhập và phân quyền cho ba vai trò Customer, Admin và Shipper. Đề xuất cách tổ chức các luồng truy cập và những trường hợp cần từ chối quyền. | Làm rõ quyền hạn và phạm vi truy cập của từng vai trò. |
| 7 | Hãy giải thích vai trò của Routes, Middleware, Controllers, Services và Repositories trong kiến trúc Backend phân tầng. | Làm rõ trách nhiệm từng tầng để tổ chức mã nguồn. |
| 8 | Hãy phân tích cách xử lý khi Shipper giao hàng không thành công, khách hàng từ chối nhận hàng hoặc đơn hàng cần được giao lại. | Xác định các tình huống giao thất bại và hướng xử lý nghiệp vụ. |
| 9 | Tôi muốn xây dựng chức năng quản lý hồ sơ cá nhân. Hãy đề xuất các thông tin cần quản lý và cách xử lý khi người dùng cập nhật thông tin. | Xác định dữ liệu hồ sơ và luồng cập nhật. |
| 10 | Tôi muốn xây dựng chức năng quên mật khẩu. Hãy phân tích các bước xử lý từ lúc người dùng yêu cầu đặt lại mật khẩu đến khi hoàn tất thay đổi mật khẩu. | Tham khảo quy trình đặt lại mật khẩu và các điều kiện xác minh. |
| 11 | Hãy đề xuất quy trình đặt hàng COD hoàn chỉnh, từ lúc khách hàng xác nhận giỏ hàng đến khi hệ thống tạo đơn hàng thành công. | Tham khảo các bước nghiệp vụ cần có trước và trong khi tạo đơn. |
| 12 | Tôi muốn xây dựng chức năng theo dõi trạng thái đơn hàng cho khách hàng. Hãy đề xuất cách hiển thị tiến trình xử lý đơn hàng để khách hàng dễ dàng theo dõi. | Định hướng cách thể hiện tiến trình đơn hàng trên giao diện khách hàng. |
| 13 | Tôi muốn xây dựng giỏ hàng cho website thương mại điện tử. Hãy phân tích các chức năng cần có và luồng xử lý khi thêm, cập nhật số lượng hoặc xóa sản phẩm khỏi giỏ hàng. | Tham khảo luồng nghiệp vụ giỏ hàng để tự triển khai. |
| 14 | Hãy giải thích mô hình kiến trúc Client–Server và cách áp dụng vào website thương mại điện tử có Frontend và Backend riêng biệt. | Hiểu cơ sở tổ chức tổng thể hệ thống trước khi triển khai. |
| 15 | Tôi muốn xây dựng chức năng quản lý hình ảnh sản phẩm. Hãy đề xuất cách tổ chức ảnh đại diện, ảnh chi tiết và ảnh theo từng biến thể. | Tham khảo cách phân loại và quản lý hình ảnh sản phẩm. |
| 16 | Tôi muốn xây dựng chức năng cấu hình trang chủ. Hãy đề xuất các thành phần nội dung có thể cho phép Admin quản lý và cách tổ chức dữ liệu tương ứng. | Xác định phạm vi cấu hình trang chủ dành cho Admin. |
| 17 | Hãy xây dựng danh sách các tình huống kiểm thử cho quy trình giao hàng giữa Admin, Shipper và Customer. | Dùng làm cơ sở kiểm thử luồng phối hợp giữa các vai trò. |
| 18 | Tôi muốn xây dựng chức năng áp dụng mã giảm giá trong giỏ hàng. Hãy phân tích các điều kiện cần kiểm tra và cách tính số tiền được giảm. | Xác định điều kiện hợp lệ và cách tính ưu đãi. |
| 19 | Hãy tư vấn cách tổ chức dữ liệu cho một sản phẩm có nhiều màu sắc và kích thước. Giải thích mối quan hệ giữa sản phẩm, biến thể và số lượng tồn kho. | Làm rõ cách quản lý sản phẩm và biến thể trước khi thiết kế dữ liệu. |
| 20 | Hãy đề xuất các chức năng cần có trong quản lý mã giảm giá, bao gồm tạo mã, cấu hình điều kiện sử dụng, thời gian áp dụng và giới hạn lượt sử dụng. | Xác định các thao tác và quy tắc quản lý mã giảm giá. |
| 21 | Tôi muốn xây dựng chức năng quản lý lịch sử thanh toán. Hãy đề xuất các thông tin cần lưu trữ và mối quan hệ giữa giao dịch thanh toán với đơn hàng. | Xác định thông tin cần theo dõi và liên kết giao dịch với đơn. |
| 22 | Tôi muốn triển khai xác minh tài khoản bằng OTP. Hãy đề xuất luồng xử lý OTP, thời gian hết hạn, giới hạn số lần nhập và cách xử lý khi người dùng yêu cầu gửi lại mã. | Xác định quy tắc gửi, xác minh và hết hạn OTP. |
| 23 | Hãy phân tích các chức năng cần có trong trang quản lý đơn hàng dành cho Admin và luồng xử lý từ khi tiếp nhận đơn đến khi hoàn tất đơn hàng. | Xác định thao tác quản trị và quy trình xử lý đơn. |
| 24 | Tôi muốn xây dựng trang Dashboard dành cho Admin. Hãy đề xuất những chỉ số thống kê cần thiết và cách tổ chức thông tin tổng quan hoạt động kinh doanh. | Tham khảo các chỉ số và cách tổ chức thông tin cho trang quản trị. |
| 25 | Hãy phân tích các trường hợp ngoại lệ có thể xảy ra trong quy trình thanh toán VNPay và đề xuất cách kiểm tra từng trường hợp. | Chuẩn bị các tình huống kiểm thử thanh toán. |
| 26 | Tôi muốn xây dựng chức năng kiểm soát tồn kho khi đặt hàng. Hãy phân tích những tình huống có thể xảy ra khi nhiều khách hàng cùng mua một biến thể sản phẩm có số lượng tồn kho thấp. | Nhận diện nguy cơ bán vượt tồn kho và các điều kiện cần kiểm tra. |
| 27 | Tôi muốn xây dựng chức năng đăng ký tài khoản cho website bán quần áo nam. Hãy phân tích các chức năng thành phần cần có, quy trình đăng ký và những điều kiện cần kiểm tra trước khi tạo tài khoản. | Phân tích nghiệp vụ đăng ký và xác định các bước xử lý cần triển khai. |
| 28 | Hãy phân tích những tình huống có thể xảy ra khi khách hàng thanh toán thành công nhưng hệ thống chưa cập nhật trạng thái đơn hàng. | Nhận diện rủi ro lệch trạng thái giữa giao dịch và đơn hàng. |
| 29 | Hãy phân tích các trạng thái đơn hàng cần thiết cho website bán quần áo và đề xuất những quy tắc chuyển đổi trạng thái hợp lệ. | Tham khảo vòng đời đơn hàng và hạn chế chuyển trạng thái sai. |
| 30 | Hãy giải thích JWT, cơ chế xác thực bằng Access Token và Refresh Token, đồng thời tư vấn cách áp dụng cho hệ thống có nhiều vai trò. | Tìm hiểu cơ chế xác thực và duy trì phiên đăng nhập. |
| 31 | Tôi muốn xây dựng trang chi tiết sản phẩm. Hãy đề xuất các thành phần giao diện và luồng xử lý khi khách hàng lựa chọn màu sắc, kích thước và số lượng mua. | Xác định nội dung trang và hành vi lựa chọn biến thể. |
| 32 | Hãy phân tích các chức năng cần có ở trang danh sách sản phẩm dành cho khách hàng, bao gồm tìm kiếm, lọc, sắp xếp và phân trang. | Lập danh sách chức năng cho trang duyệt sản phẩm. |
| 33 | Tôi muốn xây dựng chức năng quản lý sản phẩm thời trang. Hãy phân tích các thành phần cần quản lý như thương hiệu, danh mục, màu sắc, kích thước, hình ảnh và biến thể sản phẩm. | Xác định các nhóm dữ liệu và thao tác quản trị sản phẩm. |
| 34 | Dựa trên quy trình nghiệp vụ của chức năng đặt hàng, hãy đề xuất các tình huống kiểm thử quan trọng để đảm bảo đơn hàng được tạo chính xác. | Tham khảo tình huống kiểm thử cho quy trình đặt hàng. |
| 35 | Hãy giải thích cách xử lý kết quả thanh toán VNPay thông qua Return URL và IPN. Đề xuất cách phân biệt giao dịch thành công, thất bại và giao dịch chưa được xác nhận. | Hiểu vai trò của từng luồng phản hồi và cách cập nhật kết quả thanh toán. |
| 36 | Hãy đề xuất cách tổ chức trang quản lý sản phẩm để Admin có thể thêm, sửa, ẩn/hiện sản phẩm và quản lý các biến thể. | Định hướng thao tác quản trị và cách tổ chức giao diện. |
| 37 | Hãy đề xuất các chức năng cần có trong giao diện Shipper, bao gồm xem đơn được giao, xác nhận nhận đơn, cập nhật trạng thái giao hàng và ghi nhận giao hàng thất bại. | Xác định các chức năng chính dành cho vai trò Shipper. |
| 38 | Hãy tư vấn cách xây dựng chức năng thống kê doanh thu, đơn hàng và sản phẩm bán chạy. Làm rõ cách xác định dữ liệu được tính vào từng chỉ số. | Làm rõ cách tính và phạm vi dữ liệu cho các báo cáo. |
| 39 | Hãy tư vấn cách xử lý khi khách hàng hủy đơn hàng đã đặt. Cần xem xét những dữ liệu nào để đảm bảo tồn kho và lượt sử dụng mã giảm giá được khôi phục chính xác? | Làm rõ các dữ liệu cần hoàn tác khi hủy đơn. |

---

## 5. Ảo giác / sai sót AI đã tự phát hiện và xử lý (≥ 5)

| #   | Mô tả ảo giác / sai                                                     | Cách phát hiện                                                                    | Cách sửa                                                   | Minh chứng              |
| --- | ----------------------------------------------------------------------- | --------------------------------------------------------------------------------- | ---------------------------------------------------------- | ----------------------- |
| H1  | Gợi ý **“khóa giữ tồn 15 phút”** khi checkout — **không có** trong mã   | Đọc `commitCheckout` trong `order.service.ts`: trừ kho **ngay trong transaction** | Sửa AC trong `SRS_SDD.MD`: mô tả đúng `inventory_deducted` | SRS mục UC-ORD-01       |
| H2  | Sơ đồ Mermaid sequence **đặt hàng**: `opt` kèm `else` — **cú pháp lỗi** | Preview Markdown không render                                                     | Viết lại 7.7 bằng `alt`/`else` hợp lệ                      | `SRS_SDD.MD`            |
| H3  | Gắn Vitest vào `vite.config.ts` FE gây lỗi `tsc -b`                     | `npm run build` fail                                                              | Tách `vitest.config.ts` riêng                              | Commit FE               |
| H4  | Giữ **mock JWT admin** trong `useAuth` — trái cam kết API thật          | Kiểm tra rubric TC2.2 / demo hội đồng                                             | Gỡ mock, shipper chỉ map display                           | Commit FE               |
| H5  | `app.http.test.ts` import động / thiếu `describe` — test **timeout**    | `npm test` BE                                                                     | Static import `app`, tăng timeout hợp lý                   | `Fashion_Backend` tests |