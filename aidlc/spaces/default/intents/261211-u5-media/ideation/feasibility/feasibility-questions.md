# Câu hỏi Feasibility – U5 Media

Những điều đã chốt ở chương trình gốc (VPS 4 vCPU / 8 GB, PostgreSQL host dùng chung với Odoo, RustFS tự lưu trữ với bản sao R2, không dùng AWS) được lấy từ `docs/ideation/feasibility/` và không hỏi lại. Các câu dưới đây chỉ hỏi điều riêng của U5.

## Q1. [Chủ site] Ảnh thật trên production chưa có bản sao ngoài VPS đến khi nào?

Bạn đã bỏ sao lưu R2 khỏi U5 nhưng U5 phải lên production. Nếu ổ đĩa VPS hỏng thì ảnh đã tải sẽ mất.

A. Chấp nhận rủi ro đến khi làm sao lưu ở giai đoạn Operation, và giữ bản gốc ảnh ở máy riêng
B. Làm sao lưu R2 trước khi đưa ảnh thật lên production, bằng một việc riêng
C. Not yet defined
X. Other (please specify)

[Answer]: A

## Q2. [Chủ site] Đường dẫn công khai của ảnh (hostname media qua Cloudflare Tunnel) đã sẵn sàng chưa?

A. Chưa có, tôi sẽ tạo route trong tunnel khi deploy
B. Đã có route cho hostname media
C. Not yet defined
X. Other (please specify)

[Answer]: A

## Q3. [Vận hành] Ngân sách RAM cho RustFS?

Mã kiểm tra hiện chừa sẵn 448 MB RAM dùng chung cho Umami và RustFS, trên VPS đang chạy chung với Odoo.

A. Giữ 448 MB, và đo RAM thật khi chạy thử trước khi mở cho dùng
B. Cho phép tăng ngân sách nếu đo thấy không đủ, miễn Odoo không bị ảnh hưởng
C. Not yet defined
X. Other (please specify)

[Answer]: A

## Q4. [Chủ site] Nếu RustFS 1.0 gặp lỗi nặng thì làm gì?

A. Chuyển sang Garage hoặc Cloudflare R2 bằng cách đổi endpoint (S3 API chuẩn), như tài liệu đã nêu
B. Dừng lại và quyết định lại khi gặp
C. Not yet defined
X. Other (please specify)

[Answer]: A

## Q5. [Chủ site] Ảnh tải lên có cần xóa thông tin ẩn (EXIF, như vị trí chụp) không?

A. Luôn xóa khi nén sang WebP
B. Giữ nguyên thông tin ẩn
C. Not yet defined
X. Other (please specify)

[Answer]: A

## Q6. [Chủ site] Có mốc thời gian nào cho U5 không?

Tài liệu gốc ước tính bạn làm dưới 5 giờ mỗi tuần.

A. Không đặt hạn, làm theo nhịp thường
B. Có hạn cụ thể (nói rõ ngày)
C. Not yet defined
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- Q1: Chấp nhận rủi ro ảnh chưa có bản sao ngoài VPS đến khi làm sao lưu ở Operation; giữ bản gốc ảnh ở máy riêng.
- Q2: Chưa có route hostname media; bạn tạo trong tunnel khi deploy.
- Q3: Giữ ngân sách 448 MB cho RustFS và Umami; đo RAM thật khi chạy thử trước khi mở cho dùng.
- Q4: Nếu RustFS lỗi nặng thì đổi sang Garage hoặc R2 bằng cách đổi endpoint.
- Q5: Luôn xóa thông tin ẩn (EXIF) khi nén sang WebP.
- Q6: Không đặt hạn, làm theo nhịp thường.

- Looks correct
- Request changes

[Answer]: Looks correct
