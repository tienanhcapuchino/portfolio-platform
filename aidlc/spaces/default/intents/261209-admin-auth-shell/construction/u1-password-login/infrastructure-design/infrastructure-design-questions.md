# Infrastructure Design – u1-password-login – câu hỏi

Hạ tầng đã chốt (không hỏi lại): Docker Compose một VPS dùng chung, không publish port, API và admin `read_only`, secret trong `.env` quyền 600 hoặc GitHub Environments, Cloudflare Tunnel và Access ở ngoài, deploy bằng `deploy.yml` chạy tay. U1 không thêm dịch vụ, cổng hay container mới. Ba điểm sau cần bạn quyết vì chúng đổi cách vận hành.

## Q1. [Đường tới API] Trình duyệt tới `/api/admin/` bằng đường nào

Hợp đồng C2 đã chọn nginx của admin chuyển tiếp `/api/` sang API (cùng origin). Nhưng runbook (`deploy/README.md`, bảng route Tunnel) cũng dự kiến route Tunnel thứ 4: `portfolio-admin…` với đường dẫn `^/api/admin/` tới `http://api:8080`, và API hiện chỉ tin IP của cloudflared (172.30.0.10) để lấy IP thật.

- A. Chỉ nginx của admin chuyển tiếp `/api/` (một đường duy nhất cho production, local và E2E). Cần cấp địa chỉ cố định cho container `admin` (172.30.0.13), thêm vào danh sách proxy tin cậy của API và để nginx chuyển tiếp `CF-Connecting-IP`; bỏ route Tunnel thứ 4 khỏi runbook
- B. Production dùng route Tunnel thứ 4 đi thẳng vào API (IP thật qua cloudflared đã tin cậy sẵn), còn nginx `/api/` chỉ phục vụ local và E2E; hai đường khác nhau nên kiểm thử E2E không chạy đúng đường production
- X. Other (please specify)

[Answer]: Làm rõ rồi chọn lại: giống site public. Production dùng route Tunnel 4 `^/api/admin/` → api và route 5 → admin; nginx admin giữ static thuần; E2E và local dùng cấu hình nginx riêng cho E2E để tách `/api/`; ghi lại chỗ khác hợp đồng C2

## Q2. [Cấp mật khẩu seed] Cách chạy lệnh seed trên VPS mà không để lại mật khẩu trong lịch sử shell hay danh sách tiến trình

- A. Thêm `deploy/remote/seed-admin.sh` (LF, cạnh `release.sh`): hỏi email thường và mật khẩu bằng `read -s`, xuất vào biến môi trường của tiến trình và gọi `docker exec -e ADMIN_SEED_EMAIL -e ADMIN_SEED_PASSWORD portfolio-api-1 dotnet Portfolio.Api.dll seed-admin` (chỉ truyền tên biến, giá trị không nằm trên dòng lệnh)
- B. Chỉ ghi vào `deploy/README.md` cách tự gõ `docker exec -e ADMIN_SEED_PASSWORD=...` với `HISTCONTROL=ignorespace` (mật khẩu nằm trên dòng lệnh trong lúc chạy)
- X. Other (please specify)

[Answer]: A. Script deploy/remote/seed-admin.sh hỏi bằng read -s, chỉ truyền tên biến cho docker exec

## Q3. [Giữ U1 khỏi production trước U3] Cách bảo đảm `main` vẫn deploy được mà đăng nhập chưa lộ ra khi chưa có khóa và giới hạn tần suất

- A. Một cờ `AdminAuth__Enabled` (mặc định false): khi tắt, API không ánh xạ nhóm route `/api/admin` (trả 404) và admin hiện màn "chưa bật"; U3 đổi mặc định hoặc bạn bật trong `.env`. E2E và local bật cờ. Deploy bình thường không làm lộ đăng nhập
- B. Chỉ là quy tắc của bạn: không chạy `deploy.yml` cho tới khi U3 merge, ghi trong `deploy/README.md`
- X. Other (please specify)

[Answer]: A. Cờ AdminAuth__Enabled mặc định false: API không ánh xạ /api/admin (404), admin hiện màn chưa bật

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
