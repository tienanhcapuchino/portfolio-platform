# Câu hỏi NFR Design – u5-media

Đầu vào: sáu tài liệu `nfr-requirements/` (NFR2.1, NFR13.1 đến NFR13.15, NFR9.1, NFR6.x, NFR14.1, NFR15.1, NFR16.1), `functional-spec.md`, `contract-summary.md` và `technology-stack.md`. Context7 không dùng được lúc này (khóa API sai), nên mô tả thư viện dưới đây dựa trên kiến thức chung và cần xác nhận phiên bản và giấy phép khi cài đặt.

## Q1. [Kiến trúc] Chọn thư viện nào để giải mã, thu nhỏ và mã hóa WebP trong API?

A. ImageSharp: thư viện thuần .NET, không cần thư viện hệ thống trong container, đủ WebP và xóa metadata; giấy phép theo mô hình chia đôi (miễn phí cho mã nguồn mở và tổ chức nhỏ, trả phí cho tổ chức lớn), cần xác nhận khi cài đặt
B. SkiaSharp: giấy phép MIT, mã hóa WebP tốt, cần gói thư viện gốc theo hệ điều hành của image .NET
C. NetVips (libvips): rất ít bộ nhớ nhờ xử lý theo luồng, giấy phép MIT, cần thư viện gốc trong image, tích hợp phức tạp hơn
X. Other (please specify)

[Answer]: A

## Q2. [Độ tin cậy] Dọn tệp mồ côi trong kho (BR3.5) bằng cách nào?

A. Tác vụ nền trong API chạy hằng đêm: liệt kê khóa trong kho, so với bảng `media`, xóa khóa không có bản ghi và cũ hơn 24 giờ (để không xóa nhầm ảnh đang tải); ghi log số lượng
B. Chỉ dọn bằng lệnh chạy tay khi cần, không có tác vụ nền (ít code hơn, mồ côi tích lũy chậm vì hiếm xảy ra)
X. Other (please specify)

[Answer]: A

## Q3. [Hiệu năng] Hai ảnh đồng thời (NFR13.2, NFR13.15) được hạn chế bằng cơ chế nào?

A. Một cổng đồng thời trong tiến trình API (semaphore 2 chỗ, chờ tối đa 30 giây rồi `429`), có thể chỉnh số chỗ bằng cấu hình để hạ xuống 1 nếu test OOM không đạt
B. Hàng đợi tác vụ bền vững bằng bảng cơ sở dữ liệu: phức tạp hơn, không cần cho một người dùng
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- Q1: Dùng ImageSharp để giải mã, thu nhỏ, mã hóa WebP và xóa metadata; xác nhận phiên bản và giấy phép khi cài đặt.
- Q2: Tác vụ nền hằng đêm dọn tệp mồ côi: khóa trong kho không có bản ghi và cũ hơn 24 giờ bị xóa, ghi log số lượng.
- Q3: Semaphore trong API với 2 chỗ, chờ tối đa 30 giây rồi `429`; số chỗ chỉnh được bằng cấu hình.

- Looks correct
- Request changes

[Answer]: Looks correct
