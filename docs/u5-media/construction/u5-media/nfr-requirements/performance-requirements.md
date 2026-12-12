# Performance Requirements – u5-media

Đầu vào: `functional-spec.md`, `rules.md`, `requirements.md` (NFR2, NFR13, NFR14), `contract-summary.md` (C6, C16), `technology-stack.md` và [Q1], [Q2] trong `nfr-requirements-questions.md`.

| ID | Yêu cầu | Cách đo | Nguồn |
|---|---|---|---|
| NFR2.1 | Sau khi đặt hoặc gỡ ảnh bìa thành công, trang public hiện kết quả mới trong không quá 10 giây | Kiểm tra tích hợp: thao tác rồi tải trang public, đo thời gian | NFR2, BR4.3, BR5.3 |
| NFR13.1 | Xử lý một ảnh 5 MB (giải mã, thu nhỏ, mã hóa WebP, lưu) không quá 5 giây ở p95, một ảnh một lúc, trên VPS; vượt thì vẫn thành công và ghi cảnh báo trong log | Đo trên VPS khi deploy (Operation) và cục bộ trong Bolt | Q1 |
| NFR13.2 | Tối đa 40 triệu điểm ảnh mỗi ảnh và tối đa 2 ảnh xử lý cùng lúc; ảnh thứ ba chờ hàng đợi hoặc bị từ chối rõ ràng, không làm cạn bộ nhớ | Test với ảnh sát ngưỡng và ảnh vượt ngưỡng | Q2, BR1.3 |
| NFR13.14 | Giới hạn bộ nhớ: container API có `mem_limit` 448m (`deploy/docker-compose.yml`). Một ảnh 40 triệu điểm ảnh giải mã khoảng 120 đến 160 MB, nên 2 ảnh cùng lúc cộng bộ nhớ nền của API có thể chạm trần. Tiêu chí đạt: test 2 ảnh 40 triệu điểm ảnh đồng thời dưới đúng giới hạn 448m không bị OOM kill và API vẫn trả lời `/health`. Nếu không đạt thì NFR Design hạ số ảnh đồng thời xuống 1; ngưỡng 40 triệu điểm ảnh giữ nguyên | Q2, NFR13 |
| NFR13.15 | Ảnh thứ ba (khi 2 ảnh đang xử lý) chờ trong hàng đợi tối đa 30 giây rồi bị từ chối `429 rate_limited` kèm `Retry-After`; giao diện coi là lỗi tạm và có nút Thử lại (BR1.8). Mục tiêu 5 giây p95 áp cho một ảnh một lúc; khi 2 ảnh đồng thời mục tiêu là không quá 10 giây | Q1, Q2 |
| NFR13.3 | Phản hồi ảnh công khai có `Cache-Control` dài hạn và bất biến vì định danh ảnh không đổi; việc làm mới trong 10 giây (NFR2.1) áp cho tham chiếu ảnh bìa trong dữ liệu dự án, không phải nội dung ảnh | NFR2, NFR15 |
| NFR16.1 | Màn hình Media và mọi hộp thoại: lỗi axe mức nghiêm trọng và nghiêm trọng cao bằng 0; dùng được bằng bàn phím; hộp thoại có `role="dialog"` có tên, khóa focus, Esc đóng, trả focus; tiến độ và lỗi thông báo cho trình đọc màn hình (BR2.4) | NFR16 |
| NFR14.1 | Endpoint tải ảnh nhận được file đến 5 MB cộng phần đệm multipart; giới hạn khớp ở API, nginx admin và Cloudflare | Test tải đúng 5 MB và 5 MB cộng 1 byte | NFR14, BR1.2 |

## Tài nguyên

NFR9.1 nằm ở `reliability-requirements.md` và `scalability-requirements.md` (ngân sách RAM). Phục vụ ảnh công khai (C16) dùng cache dài hạn vì nội dung bất biến theo định danh (xem NFR13.3 ở bảng trên; chi tiết cấu hình quyết ở Infrastructure Design).

## Sources

- `functional-spec.md`, `rules.md`, `requirements.md`, `contract-summary.md`, `technology-stack.md`
- `nfr-requirements-questions.md` ([Q1], [Q2])

## Assumptions & Open Questions

None.
