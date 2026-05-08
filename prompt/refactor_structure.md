1. trong scr tạo folder dto nếu chưa có
2. kiểm tra trong dto có folder tương ứng chưa ( ví dụ bạn đang làm về chức năng của product thì tìm xem có folder của product chưa, chưa có thì tạo)
3. trong folder product , nếu bạn muốn khai báo field kiểu dữ liệu cho product thì kiểm tra có productDto chưa , chưa có thì tạo , có rồi thì update trong đó , mỗi xxxDto nên tách riêng ra , không nên gộp chung

-----

4. kiểm tra có controller tương ứng chưa , đặt tên là theo chức năng ví dụ như productController , sizeController , .... trong controller chỉ chưa logic gọi request , response thôi ( kiểu khai báo api ý )

5. trong service mới là ruột của api , ở đây xử lý logic nếu gọi thành công thì sao , thất bại thì do , do đâu rồi quăng lỗi tương ứng

6. validate trước khi vào controler thì có middleware valitdate , nên tạo riêng , không gom chung nhé