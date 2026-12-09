# Kết quả smoke test

Đối chiếu với kế hoạch trong `deployment-strategy.md` và `cd-config.md`; môi trường theo `environment-inventory.md`. Không có `build-test-results` (Construction bỏ qua trong workflow này).

## Smoke trong mạng VPS (bước `smoke` của `release.sh`, mỗi lần deploy)

| Kiểm tra | Kỳ vọng | Kết quả |
| --- | --- | --- |
| `/health/ready` của api | 200 | Đạt |
| Trang chủ của web | 200 | Đạt |

Smoke lỗi thì workflow tự khôi phục bản `current`; lần deploy thành công không phải khôi phục.

## Kiểm qua tên miền (sau khi chuyển apex, 08/12/2026)

| Kiểm tra | Kỳ vọng | Kết quả |
| --- | --- | --- |
| `https://tienanh2709.id.vn/` | 200 | Đạt |
| `https://tienanh2709.id.vn/health/ready` | 200 | Đạt |
| `https://tienanh2709.id.vn/internal/revalidate` | 404 (route chặn) | Đạt |
| `https://www.tienanh2709.id.vn/` | 301 về apex | Đạt (sau khi sửa điều kiện hostname của Redirect Rule) |
| Odoo `odoo-platform.tienanh2709.id.vn` | Vẫn truy cập được | Đạt |

## Sau khi bật bảo vệ biên (09/12/2026)

- Trang chủ vẫn 200 sau khi bật Bot Fight Mode và rule rate limit `portfolio-public-per-ip`.
- Kiểm rate limit bằng vòng lặp `curl` tuần tự không vượt ngưỡng; bài kiểm song song chưa ghi nhận kết quả.

## Chưa kiểm

- Bước kiểm `PUBLIC_BASE_URL` trong deploy (biến chưa đặt).
- Giám sát uptime ngoài VPS (chưa có).
