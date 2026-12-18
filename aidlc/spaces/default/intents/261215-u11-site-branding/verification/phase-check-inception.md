# Phase check: Inception → Construction (U11 Site Branding)

**Kết quả: ĐẠT, có ghi chú.** Không còn `GAP` ở các bảng truy vết: cả 34 yêu cầu chức năng (FR21.1 đến FR27.2) đều có mục tiêu ở domain-design và units-generation. Công cụ truy vết chạy ở chế độ sinh (không có chế độ kiểm tra riêng), nên việc đối chiếu ID giữa `requirements.md`, `traceability.json` của hai stage và `unit-of-work-story-map.md` được làm bằng cách đọc, và người đánh giá kiến trúc cũng đối chiếu độc lập ở hai stage đó.

Nguồn: `inception/requirements-analysis/traceability.json`, `inception/domain-design/traceability.json`, `inception/units-generation/traceability.json` (User Stories và Contract Design không có bảng truy vết ở intent này), và `inception/delivery-planning/bolt-plan.md`.

| Stage | Số ID | Trạng thái | Ghi chú |
|---|---|---|---|
| requirements-analysis | 34 FR con và 5 NFR | Đủ | Mọi ID trong `requirements.md` có trong `traceability.json` |
| domain-design | 34 FR | 34 OK | Mỗi yêu cầu trỏ tới component hoặc entity (Branding, SiteSettings, PublicSite, AdminApp, CacheRefresh, Media, MediaUsage) |
| units-generation | 34 FR | 34 OK | Mọi yêu cầu thuộc U11 |

## Điểm mở chuyển sang Construction

- OQ-U11-1, 2, 3, 5, 7: khóa phiên bản và hợp đồng lưu, kích thước tối thiểu favicon, giới hạn độ dài chuỗi, cú pháp `{year}` và `{name}`, vị trí ô "Tên site" (Functional Design).
- OQ-U11-4: bảng màu cụ thể của bốn theme mới và độ tương phản đo được (Code Generation, qua bộ kiểm tra tự động C1).
- NFR Requirements: thời hạn chờ, `Cache-Control`, giới hạn tần suất và địa chỉ client sau Tunnel của endpoint đọc công khai; NFR Design: cách bù khi mất tín hiệu làm mới cache (dùng chung OQ-U6-7).
- OQ-U11-8: FR23.1 hiểu hẹp (một ảnh favicon, không sinh kích thước); đã được chủ dự án xác nhận ở gate Domain Design.
- Việc ngoài mã của chủ dự án: mở rộng route 4 của Cloudflare Tunnel thành `^/api/(admin|public/(media|branding))/` trước hoặc cùng lần deploy U11 (contract-summary C11, external-dependency-map).
- Yêu cầu mở rộng do chủ dự án chọn ở Domain Design: trường "Tên site" (OQ-U11-7, ADR-U11-002); `requirements.md` đã duyệt không đổi.
- Điểm mở R-xx của review ở từng stage đã được chấp nhận ở cổng duyệt tương ứng.
