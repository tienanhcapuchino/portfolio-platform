# Performance Requirements – u4-admin-shell

Đầu vào: `functional-spec.md` và `rules.md` (U4), `requirements.md` (NFR3, NFR7), `construction/u3-lockout-limits/nfr-requirements/performance-requirements.md`.

| ID | Yêu cầu | Cách kiểm |
|---|---|---|
| NFR3.20 | Bundle admin giữ trong giới hạn dung lượng hiện có của `verify.ps1`, không nâng ngưỡng; mã mới (khung, sidebar, toast, ngăn kéo, theme) tự viết, không thêm gói ([Q1], [Q4]). Nếu vượt thì tối ưu mã (nạp lười) trước khi bàn đổi ngưỡng. | `verify.ps1` (kiểm bundle) |
| NFR3.21 | Script Turnstile nạp từ Cloudflare lúc chạy, không nằm trong bundle; chỉ nạp ở L1 (không nạp ở khung sau đăng nhập). | Test Vitest: script chỉ chèn ở L1 |
| NFR3.22 | Lời gọi `siteverify` thêm tối đa 5 giây vào `login` trong trường hợp xấu nhất và thường dưới một giây; ngân sách thời gian băm mật khẩu của U1 giữ nguyên và không bị tính lại. | Test tích hợp đo thời gian với bộ xác minh giả; ghi chú thiết kế |
| NFR3.23 | Lần kiểm nền khi tab hiện lại là đúng một lời gọi `session` rẻ, không thăm dò định kỳ và không bộ hẹn giờ khi tab đứng yên (BR30.2). | Test Vitest: không có `setInterval` ở khung |
| NFR3.24 | Chống nháy theme: lớp `light` hoặc `dark` được đặt bởi `/theme-init.js` trước khi bundle chạy, nên khung đầu tiên đã đúng theme; tệp dưới 1 KB, cùng nguồn, nạp đồng bộ ở `<head>`, và nginx đã phục vụ nó với `no-cache` qua nhánh mặc định của `map` (không cần đổi nginx; `config.js` là `no-store`). | E2E trên ảnh Docker: kiểm lớp trên phần tử gốc trước khi React gắn |
| NFR3.25 | Lighthouse Accessibility ≥ 95 cho trang đăng nhập, đo với `challenges.cloudflare.com` bị chặn trong phép đo ([Q5]); các ngưỡng của 5 trang web của U1 giữ nguyên. Phạm vi chấm của L1 admin là ngoại lệ có chủ đích: chỉ nhóm Accessibility ≥ 95, vì `apps/admin/index.html` có `noindex, nofollow` và không có meta description nên SEO của trang admin luôn dưới 95 và không có ý nghĩa; Performance và Best Practices của L1 admin được ghi nhận nhưng không chặn. | Runner Lighthouse của `test.yml` (`deploy/lighthouse/run.mjs`, gọi CLI lighthouse; không phải Lighthouse CI): hiện `LIGHTHOUSE_URLS` chỉ có 5 trang web và chạy `network_mode: service:web` nên không tới được admin, vì vậy Code Generation thêm L1 admin vào phép đo (địa chỉ admin trong Compose test) với `--blocked-url-patterns=*challenges.cloudflare.com*`; `urlsFromEnv` và `runLighthouse` nhận danh sách nhóm chấm theo từng URL (L1 admin chỉ Accessibility); `scripts/tests/u1/lighthouse.test.mjs` được thêm test cho danh sách nhóm theo URL và cờ chặn |

## Assumptions & Open Questions

### Assumptions

- Tải là một người dùng nên không đặt ngân sách thời gian mili-giây mới cho khung; các ngân sách của U1 đến U3 giữ nguyên. [assumption]
- Việc chặn `challenges.cloudflare.com` trong Lighthouse cần cờ `--blocked-url-patterns` của CLI lighthouse trong `deploy/lighthouse/run.mjs`; chi tiết chốt ở Code Generation. [assumption]

### Open questions

None.

## Sources

- `construction/u4-admin-shell/functional-design/rules.md`
- `construction/u3-lockout-limits/nfr-requirements/performance-requirements.md`
- `inception/requirements-analysis/requirements.md`
