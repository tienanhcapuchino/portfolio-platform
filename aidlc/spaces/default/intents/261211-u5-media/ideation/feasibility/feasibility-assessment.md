# Feasibility Assessment – U5 Media

Đầu vào: `ideation/intent-capture/intent-statement.md` (mục tiêu, thước đo thành công, phạm vi của U5) và `feasibility-questions.md` (Q1–Q6). Không có Market Research cho việc này (bước đó đã bỏ qua). Đánh giá chung của chương trình gốc nằm ở `docs/ideation/feasibility/` và không lặp lại ở đây.

## Kết luận

**Khả thi.** U5 dùng stack đã chốt (RustFS qua S3 API chuẩn, .NET 10, Vite + React). Rủi ro cần theo dõi là bộ nhớ của RustFS trên VPS dùng chung với Odoo, và việc ảnh thật lên production khi chưa có bản sao ngoài VPS.

| Khía cạnh | Đánh giá | Ghi chú |
| --- | --- | --- |
| Kỹ thuật | Khả thi | RustFS dùng S3 API chuẩn; có lối thoát sang Garage hoặc R2 bằng cách đổi endpoint (Q4) |
| Tài nguyên VPS | Khả thi, cần đo | Ngân sách 448 MB dùng chung cho Umami và RustFS; đo RAM thật trước khi mở cho dùng (Q3) |
| Dữ liệu và riêng tư | Khả thi | Xóa thông tin ẩn (EXIF) khi nén sang WebP (Q5) |
| Dữ liệu an toàn | Rủi ro đã chấp nhận | Ảnh trên production chưa có bản sao ngoài VPS đến khi làm sao lưu ở Operation; chủ site giữ bản gốc ở máy riêng (Q1) |
| Thời gian | Không ràng buộc | Không đặt hạn (Q6) |

## Điểm tích hợp nhạy cảm

| Điểm | Vì sao nhạy cảm | Hướng xử lý cần thiết kế |
| --- | --- | --- |
| RustFS trên VPS dùng chung với Odoo | Dịch vụ mới, RAM chung với Umami; sai giới hạn có thể ảnh hưởng Odoo | Đặt giới hạn RAM cho container, đo thật khi chạy thử, quyết ở Infrastructure Design (Q3) |
| Hostname media qua Cloudflare Tunnel | Route chưa có (Q2) | Chủ site tạo route khi deploy; Infrastructure Design nêu hostname và Cache Rule |
| Không publish port trong Docker Compose | Ràng buộc của dự án | RustFS chỉ truy cập qua mạng nội bộ Compose và tunnel |

## Tiêu chí liên quan tới phạm vi đã xác nhận

Thước đo thành công gồm việc lên production và tải được ảnh thật (xem `intent-statement.md`). Vì vậy việc tạo route media và đo RAM thật là điều kiện của lần deploy U5.

## Assumptions & Open Questions

- Phần chọn ảnh bìa dự án (chuyển từ U6 sang U5) làm ranh giới U5/U6 thay đổi so với tài liệu đã duyệt; cần chốt ở Requirements Analysis. [assumption]
- Giới hạn RAM cụ thể của container RustFS chưa chốt; quyết ở Infrastructure Design sau khi đo.
