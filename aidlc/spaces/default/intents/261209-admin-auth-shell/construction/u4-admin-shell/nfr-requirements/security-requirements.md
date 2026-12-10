# Security Requirements – u4-admin-shell

Đầu vào: `functional-spec.md` và `rules.md` (U4, BR26–BR32), `entities.md`, `requirements.md` (NFR1–NFR5, NFR7, NFR8), `contract-summary.md`, `deploy/admin/nginx.conf`, quy tắc dự án về bí mật, và [Q1]–[Q6] của NFR Requirements.

## Mô hình mối đe dọa của U4

Tài sản: phiên admin, mật khẩu (qua form đăng nhập), khóa bí mật Turnstile, dữ liệu hiển thị trong khung (email, số mã khôi phục). Kẻ tấn công mới ở U4: bot đoán mật khẩu hoặc đánh vào bước 1 (chặn bằng Turnstile ở BR32 cộng khóa tài khoản và giới hạn tần suất của U3), mã độc chèn qua script bên thứ ba (hạn chế bằng CSP), và người dùng chung máy đọc dữ liệu cũ trong trình duyệt (hạn chế bằng việc không lưu dữ liệu nhạy cảm cục bộ). Cloudflare Access đứng trước admin vẫn là lớp ngoài cùng và không thay thế Turnstile.

## Yêu cầu

| ID | Yêu cầu | Cách kiểm |
|---|---|---|
| NFR1.29 | `login` chỉ đi tiếp khi `siteverify` của Cloudflare báo thành công: token thiếu, sai, đã dùng, hết hạn, hoặc Cloudflare không trả lời trong 5 giây đều là `403 turnstile_failed`; không bao giờ bỏ qua khi Cloudflare lỗi (BR32.1, BR32.3). | Test API với bộ xác minh giả: các trường hợp thành công, thất bại, hết hạn gọi, lỗi mạng, token thiếu và token dài quá 2048 ký tự (đều 403); API gửi `remoteip` là địa chỉ khách đã tin cậy và kiểm `ExpectedHostname` khi cấu hình |
| NFR1.30 | Thứ tự của `login` là: giới hạn tần suất, bảo vệ chung và kiểm đầu vào, Turnstile, cổng khóa, băm mật khẩu. Request bị Turnstile từ chối không cộng `failedAttempts`, không tạo SecurityEvent, không xóa `pf_pending`, và không cho biết tài khoản có đang khóa không (BR32.2, BR32.3, BR21.3). | Test API: tài khoản đang khóa và token sai trả 403 chứ không 423; token đúng trả 423; bộ đếm không đổi sau 403 |
| NFR1.31 | Lời gọi `siteverify` có giới hạn: hết hạn tổng 5 giây, không thử lại, tối đa 20 lời gọi đồng thời, lời gọi thứ 21 bị từ chối ngay như một lần thất bại (BR32.3). | Test tích hợp với bộ xác minh chậm giả và 25 request song song, đặt chính sách `admin-login` ở mức cao trong cấu hình test để giới hạn tần suất (10 mỗi phút mỗi IP) không che giới hạn này; lời gọi bị từ chối vì vượt 20 ghi log mức cảnh báo |
| NFR1.32 | Khóa bí mật Turnstile chỉ đến từ biến môi trường `Turnstile__SecretKey`; không nằm trong repository, ảnh Docker, CSDL, `config.js`, log hay phản hồi lỗi. Token của request không được lưu hay ghi log. Khóa site là công khai và đi vào `config.js` sau khi script kiểm ký tự (BR32.5). | Test log với giá trị đánh dấu; quét secret (gitleaks) của `verify.ps1` cho repository; test kiểm Dockerfile và Compose không có `Turnstile__SecretKey` mang giá trị (Trivy của `test.yml` chỉ quét lỗ hổng nên không dò bí mật trong ảnh); test script `40-runtime-config.sh` với khóa site có ký tự lạ |
| NFR1.33 | Production với `AdminAuth__Enabled` bật từ chối khởi động nếu `Turnstile__Enabled` tắt hoặc `Turnstile__SecretKey` hoặc `Turnstile__SiteKey` rỗng (`Turnstile__SiteKey` là biến của API, cùng giá trị với `TURNSTILE_SITE_KEY` mà container admin đọc để sinh `config.js`; cả hai lấy từ `shared/.env`, và `release.sh` kiểm hai biến khớp nhau trước khi deploy); khi đăng nhập admin tắt thì API công khai chạy bình thường. Chỉ Development được tắt cờ (BR32.5). | Test khởi động (xanh và đỏ) trong môi trường Production giả |
| NFR1.34 | CSP của admin là đúng chuỗi ở BR32.6: chỉ thêm `script-src 'self' https://challenges.cloudflare.com` và `frame-src https://challenges.cloudflare.com`, không `unsafe-inline` hay `unsafe-eval`; `nginx.conf` và `nginx.e2e.conf` giữ cùng CSP. Đây là sự nới CSP đã được chủ dự án duyệt trong chat ngày 2026-12-10 (câu hỏi "Nới CSP", trả lời "Duyệt"), theo quy tắc "nếu cần nới CSP thì dừng và hỏi lại" của U1 và U2; nó sửa NFR6 ("CSP và `nginx.conf` của production không đổi") chỉ cho Turnstile, và `requirements.md` được cập nhật tương ứng ở cuối Construction. Test `container-files.test.ts` đang khẳng định đúng chuỗi CSP cũ nên phải cập nhật sang chuỗi mới cùng `nginx.e2e.conf`. | Test script so hai tệp nginx với chuỗi CSP đích; `container-files.test.ts` cập nhật; E2E khẳng định console của L1 không có lỗi CSP (nếu widget hóa ra cần thêm `connect-src` thì phải xin chủ dự án duyệt riêng, không tự thêm). Các tệp phải đổi: `nginx.conf`, `nginx.e2e.conf`, `container-files.test.ts`, Compose production và e2e (truyền `Turnstile__*` cho API và `TURNSTILE_SITE_KEY` cho admin), `40-runtime-config.sh` (ghi thêm khóa site vào `config.js`), `release.sh` preflight (hiện chỉ cảnh báo thiếu `ADMIN_ENCRYPTION_KEY`; nay kiểm khóa Turnstile), `scripts/lib/compose-rules.ps1` cùng các test Compose liên quan, và `scripts/tests/u1-repo-rules.tests.ps1` (dòng khẳng định lớp thuộc sàn 90% hay 80% theo `LoginClassPattern`) |
| NFR1.35 | Dữ liệu trình duyệt của U4 không chứa bí mật: `sessionStorage` chỉ giữ `expiresAt` của phiên đã đóng nhắc (BR28.3) và `localStorage` chỉ giữ `light` hoặc `dark` (BR29.1); không email, mã khôi phục hay token. Script `/theme-init.js` cùng nguồn, không nội tuyến. | Test Vitest kiểm khóa và giá trị lưu; test E2E không có script nội tuyến |
| NFR1.36 | Toast và thông báo hết phiên dịch theo mã lỗi, không lấy chữ từ API (BR31.2): không phản hồi API nào có thể chèn HTML vào giao diện; mọi chuỗi hiển thị qua React, không dùng `dangerouslySetInnerHTML`. | Test Vitest với phản hồi lỗi chứa HTML; thêm quy tắc ESLint cấm `dangerouslySetInnerHTML` cho `apps/admin` (hiện chưa có) |
| NFR1.37 | Vùng chứa widget có nhãn trợ năng và `lang` theo ngôn ngữ admin, nút Đăng nhập bị khóa có dòng lý do liên kết bằng `aria-describedby` (BR32.4); `turnstileToken` không bao giờ được ghi vào log, `console`, URL hay nhật ký của api-client và MSW; phần Origin, CORS và CSRF (`X-Portfolio-Admin`) của `login` không đổi. | Test Vitest kiểm nhãn và `aria-describedby`; test Vitest kiểm không có `console` chứa token; test API xác nhận CSRF và Origin giữ nguyên |

## Assumptions & Open Questions

### Assumptions

- Cloudflare Access không thay Turnstile: Access xác thực danh tính ở biên, Turnstile chặn bot trên form; chủ dự án yêu cầu cả hai. [assumption]
- Giới hạn 20 lời gọi đồng thời và hết hạn 5 giây là giá trị đề xuất cho một người dùng; điều chỉnh bằng cấu hình nếu thực tế khác. [assumption]
- Lighthouse với `challenges.cloudflare.com` bị chặn trong phép đo ([Q5]) chỉ đo trang của ta; trợ năng của widget (iframe do Cloudflare quản) được phủ bằng axe E2E loại iframe, nên sự trợ năng bên trong iframe không do ta kiểm. [assumption]

### Open questions

None.

## Sources

- `construction/u4-admin-shell/functional-design/rules.md` (BR26–BR32), `entities.md`
- `construction/u3-lockout-limits/nfr-requirements/security-requirements.md`
- `inception/requirements-analysis/requirements.md`
- `deploy/admin/nginx.conf`
- `construction/u4-admin-shell/nfr-requirements/nfr-requirements-questions.md` ([Q1]–[Q6])
