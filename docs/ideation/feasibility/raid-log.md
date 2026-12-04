# RAID Log – Portfolio cá nhân

Đầu vào: `ideation/intent-capture/intent-statement.md`, `ideation/market-research/competitive-analysis.md`, `ideation/market-research/market-trends.md`, `ideation/market-research/build-vs-buy.md`, `feasibility-questions.md`.

## Risks

| ID | Rủi ro | Khả năng | Tác động | Giảm thiểu | Nguồn |
| --- | --- | --- | --- | --- | --- |
| R1 | Thời gian kéo dài 8–12 tháng trở lên làm mất động lực hoặc lỡ đợt tìm việc | Cao | Cao | Chia bolt nhỏ, mỗi bolt có kết quả nhìn thấy được; ghi chú sau mỗi bolt; chủ site đã chấp nhận | Q7, Q10; intent-statement |
| R2 | Thay đổi cấu hình PostgreSQL host (mở cho Docker, `pg_hba`, UFW) làm gián đoạn Odoo | Trung bình | Cao | Database/user riêng; backup cấu hình trước khi sửa; kiểm tra Odoo sau mỗi thay đổi; dùng `restart` đúng cách theo runbook | Q3; 02-runbook-cloudflare-vps.md |
| R3 | RustFS 1.0 còn mới, có lỗi hoặc thay đổi | Trung bình | Trung bình | Bản sao R2 bắt buộc; S3 API chuẩn cho phép chuyển Garage/R2 | build-vs-buy.md; market-trends.md |
| R4 | Khối lượng nội dung song ngữ (≥ 6 case study + 4 blog, tự viết) là nút thắt ra mắt | Cao | Trung bình | Viết nội dung song song với các bolt kỹ thuật | Q8; intent-statement |
| R5 | Số liệu case study vi phạm NDA công ty cũ | Thấp | Cao | Xét từng dự án, ẩn danh và làm tròn khi cần | Q5 |
| R6 | Đổi route apex làm ảnh hưởng route Odoo trên cùng tunnel | Thấp | Cao | Chỉ sửa route apex/`www`; kiểm tra Odoo bằng các lệnh trong runbook | intent-statement; 02-runbook-cloudflare-vps.md |
| R7 | Test không chạy mỗi PR nên lỗi có thể nằm trên `main` tới lần chạy test kế tiếp | Trung bình | Thấp | Chạy `test.yml` trước khi merge PR lớn; deploy mặc định gọi test | 01-guideline-ky-thuat.md, mục 12 |

## Assumptions

| ID | Giả định | Chủ | Trạng thái |
| --- | --- | --- | --- |
| A1 | Uptime ≥ 99.5% đo trên cửa sổ 30 ngày bằng dịch vụ ngoài VPS | Chủ site | Đã chấp nhận ở Intent Capture |
| A2 | Độ trễ ≤ 10 giây đo từ lúc lưu thành công tới lần tải trang public kế tiếp | Chủ site | Đã chấp nhận ở Intent Capture |
| A3 | Ước tính 150–250 giờ; hiệu chỉnh ở Delivery Planning | Chủ site | Chưa kiểm chứng |
| A4 | Giới hạn phút GitHub Actions miễn phí cho repo private đủ dùng | Chủ site | Chưa kiểm chứng (build-vs-buy.md) |

## Issues

| ID | Vấn đề | Hành động |
| --- | --- | --- |
| I1 | `vision.md` ghi VPS 2 vCPU / 4 GB; thực tế 4 vCPU / 8 GB (Q2) | Cập nhật `docs/vision.md` và `docs/technical-environment.md` |
| I2 | Guideline ghi container `postgres:17` riêng; đã chọn dùng PostgreSQL host (Q3) | Ghi thành ADR ở Domain Design; cập nhật guideline |
| I3 | Điểm khác biệt chính trên trang chủ chưa chốt (competitive-analysis.md) | Chốt trước Rough Mockups |
| I4 | Runbook còn việc dở: quyết định `listen_addresses` của PostgreSQL, user `deploy`, Access cho admin/stats/logs/storage | Xử lý ở Environment Provisioning |

## Dependencies

| ID | Phụ thuộc | Loại |
| --- | --- | --- |
| D1 | Tunnel `vps-portfolio` và `cloudflared` systemd đang chạy | Hạ tầng sẵn có |
| D2 | PostgreSQL 17 host | Hạ tầng sẵn có, dùng chung Odoo |
| D3 | Cloudflare gói Free (Zero Trust, R2, Turnstile, Email Routing) | Dịch vụ bên ngoài |
| D4 | GitHub (Actions, GHCR, Environments) | Dịch vụ bên ngoài |
| D5 | Dịch vụ uptime ngoài VPS (UptimeRobot hoặc Better Stack) | Dịch vụ bên ngoài |
| D6 | Docker Desktop (WSL 2) trên máy dev cho Testcontainers | Môi trường dev |

## Assumptions & Open Questions

None.
