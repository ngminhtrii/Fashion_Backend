# BẢNG PHÂN CÔNG CÔNG VIỆC VÀ DANH MỤC TÁC VỤ

- **Đề tài:** Xây dựng Website cửa hàng thời trang nam (FashionStore)
- **Sinh viên:** Nguyễn Minh Trí — MSSV: `21110858`
- **Giảng viên hướng dẫn:** ThS. Nguyễn Minh Đạo

**Thời gian thực hiện:** 13 tuần

---

## Mục tiêu đề tài

Xây dựng website thương mại điện tử phục vụ hoạt động kinh doanh của một cửa hàng thời trang nam. Hệ thống hỗ trợ khách hàng mua sắm trực tuyến, đồng thời hỗ trợ cửa hàng quản lý sản phẩm, tồn kho, đơn hàng, thanh toán và giao hàng.

Phạm vi đề tài tập trung vào mô hình **một cửa hàng**, với ba nhóm người dùng chính:

| Vai trò | Mục tiêu sử dụng |
| --- | --- |
| **Customer** | Mua sắm, đặt hàng, thanh toán và theo dõi đơn hàng |
| **Admin** | Quản lý sản phẩm, tồn kho, khuyến mãi, đơn hàng và phân công giao hàng |
| **Shipper** | Tiếp nhận đơn được phân công và cập nhật trạng thái giao hàng |

Kiến trúc giải pháp: **Client – Server** — giao diện gọi **REST API**, dữ liệu lưu trên **PostgreSQL,** thanh toán **COD** và **VNPay**.

---

## Công nghệ sử dụng

### Frontend (`Fashion_Frontend`)

| Nhóm                  | Công nghệ / thư viện                                     |
| --------------------- | -------------------------------------------------------- |
| **Nền tảng**          | React 18, TypeScript, Vite 6                             |
| **Điều hướng & HTTP** | React Router 7, Axios                                    |
| **Giao diện**         | Tailwind CSS, Ant Design, Material UI, React Icons       |
| **Biểu đồ & media**   | Chart.js, React Chart.js 2, MUI X Charts, Slick Carousel |
| **Form & xác thực**   | Formik, Yup, JWT                                         |
| **Thông báo**         | react-i18next, react-hot-toast, react-toastify           |
| **Chất lượng mã**     | ESLint, TypeScript ESLint; Vitest (kiểm thử unit)        |
| **Triển khai**        | Build tĩnh (`dist/`), cấu hình qua biến môi trường       |

### Backend (`Fashion_Backend`)

| Nhóm                      | Công nghệ / thư viện                                      |
| ------------------------- | --------------------------------------------------------- |
| **Nền tảng**              | Node.js, Express 4, TypeScript                            |
| **Cơ sở dữ liệu**         | PostgreSQL, truy vấn SQL qua **MyBatis XML**              |
| **Bảo mật & API**         | JWT, Helmet, CORS, `express-rate-limit`, cookie HTTP-only |
| **Kiểm tra dữ liệu**      | Zod, `class-validator` / `class-transformer`              |
| **Thanh toán & tích hợp** | VNPay, **Cloudinary**, **Nodemailer**                     |
| **AI & nội dung**         | Google Generative AI, import sản phẩm Excel               |
| **Vận hành**              | `node-cron`, Morgan, Multer , migration SQL               |
| **Chất lượng mã**         | Vitest, Supertest, GitHub Actions                         |

---

## Lịch công việc theo tuần

| TT | Thời gian | Công việc | Ghi chú | Kết quả |
|---|---|---|---|---|
| 1 | 21/09–27/09/2026 | Khảo sát website thương mại điện tử, tìm hiểu giao diện, chức năng và luồng sử dụng của khách hàng, quản trị viên | | Hoàn thành khảo sát giao diện, luồng đặt hàng, quản lý và phân tích chức năng của các hệ thống tham khảo |
| 2 | 28/09–04/10/2026 | Phân tích yêu cầu, xác định phạm vi, nhóm người dùng, chức năng chính và tiêu chí hoàn thành | | Có tài liệu phân tích yêu cầu, xác định đầy đủ phạm vi dự án, vai trò người dùng và tiêu chí nghiệm thu |
| 3 | 05/10–11/10/2026 | Thiết kế hệ thống: kiến trúc, cơ sở dữ liệu, API và giao diện mẫu cho các luồng chính | | Hoàn thành sơ đồ kiến trúc, mô hình cơ sở dữ liệu, đặc tả API và giao diện mẫu |
| 4 | 12/10–18/10/2026 | Khởi tạo dự án, cấu hình môi trường và cơ sở dữ liệu, xây dựng đăng ký, đăng nhập và phân quyền tài khoản | | Dự án khởi tạo thành công, hoàn tất cấu hình, đăng ký, đăng nhập, xác thực và phân quyền |
| 5 | 19/10–25/10/2026 | Xây dựng quản lý danh mục, thương hiệu, sản phẩm, kích thước, màu sắc và biến thể sản phẩm | | Quản trị viên có thể thêm, sửa, xóa và tra cứu danh mục, thương hiệu, thuộc tính và biến thể sản phẩm |
| 6 | 26/10–01/11/2026 | Xây dựng trang danh sách, chi tiết sản phẩm, tìm kiếm, lọc sản phẩm, bộ sản phẩm và câu hỏi sản phẩm | | Trang sản phẩm hiển thị đầy đủ, hỗ trợ tìm kiếm, lọc, xem chi tiết và gửi câu hỏi |
| 7 | 02/11–08/11/2026 | Xây dựng giỏ hàng, danh sách yêu thích và luồng đặt hàng | | Người dùng có thể thêm sản phẩm vào giỏ hàng, lưu yêu thích và tạo đơn hàng thành công |
| 8 | 09/11–15/11/2026 | Xây dựng quản lý đơn hàng, cập nhật trạng thái xử lý, giao hàng và theo dõi đơn | | Quản trị viên quản lý được đơn hàng, cập nhật trạng thái và theo dõi luồng xử lý |
| 9 | 16/11–22/11/2026 | Tích hợp thanh toán VNPay và các thông báo liên quan đến đơn hàng | | Thanh toán VNPay hoạt động, hệ thống ghi nhận kết quả thanh toán và gửi thông báo đơn hàng |
| 10 | 23/11–29/11/2026 | Xây dựng mã giảm giá, quản lý banner/trang chủ và trang tổng quan quản trị | | Hoàn tất quản lý mã giảm giá, banner, nội dung trang chủ và dashboard quản trị |
| 11 | 30/11–06/12/2026 | Xây dựng đánh giá sản phẩm, bài viết/blog và các chức năng nội dung liên quan | | Người dùng có thể đánh giá sản phẩm và xem bài viết, quản trị viên quản lý được đánh giá và blog |
| 12 | 07/12–13/12/2026 | Tích hợp AI, email và bản tin định kỳ, kết nối và kiểm thử liên thông các chức năng | | Gợi ý AI, gửi email/bản tin định kỳ hoạt động, các luồng liên thông được kiểm thử |
| 13 | 14/12–20/12/2026 | Kiểm thử tổng thể, sửa lỗi, hoàn thiện tài liệu cài đặt và hướng dẫn sử dụng, chuẩn bị triển khai và nghiệm thu | | Hệ thống hoàn thiện, xử lý lỗi chính, có tài liệu cài đặt, hướng dẫn sử dụng và sẵn sàng nghiệm thu |
