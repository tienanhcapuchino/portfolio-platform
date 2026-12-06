# Câu hỏi Infrastructure Design – u3-public-site

Đã đọc: `nfr-design/*`, `nfr-requirements/*`, `deploy/docker-compose.yml`, `deploy/README.md` (bảng route tunnel đã có rule `^/internal/` → 404 trước mọi route tới `web`), `src/Portfolio.Api/appsettings.json`. Phần lớn quyết định hạ tầng đã được U1 chốt (Compose, tunnel, không publish port, Seq, tmpfs, `read_only`), nên chỉ còn 3 điểm cần bạn quyết.

## Q1. Hạn mức `public-read` khi web gọi API (hệ quả của Review NFR Design)

Để API đếm đúng từng khách của `cv.pdf`, web phải được tin cậy khi gửi `CF-Connecting-IP`. Nhưng `public-read` (120 yêu cầu/phút, `Scope: Shared`, `Subjects: TrustedProxyOnly`) chỉ miễn cho yêu cầu **không** đi qua proxy tin cậy. Nếu chỉ thêm web vào `TrustedProxies`, mọi lời gọi dựng trang của web (không mang `CF-Connecting-IP`) sẽ gộp vào một nhóm 120/phút và có thể bị 429 khi làm mới nhiều thẻ, khởi động nóng, hay tải cao.

A. Tách hai khái niệm: thêm cấu hình `ClientAddress__InternalClients` = địa chỉ tĩnh của web (`172.30.0.14`). Web được tin khi gửi `CF-Connecting-IP`; yêu cầu từ web **không** mang header (dựng trang) được miễn `public-read` như lưu lượng nội bộ; yêu cầu `cv.pdf` mang IP khách vẫn đếm theo `cv-download` theo IP khách. Cần sửa nhỏ `ClientAddress`/`RateLimitingRegistration` của U2 và thêm test. (Khuyến nghị)
B. Thêm chính sách riêng `web-ssr` (1.200/phút, theo địa chỉ web) cho lưu lượng dựng trang; web vẫn nằm trong `TrustedProxies`. Không đổi logic U2 nhưng có hai nhóm giới hạn và một ngưỡng tùy ý.
C. Không cho web gửi `CF-Connecting-IP`: `cv.pdf` giới hạn theo địa chỉ web, tức 10 lượt tải CV mỗi phút cho toàn bộ khách (không đạt NFR6.25 "mỗi IP").
X. Other (please specify)

[Answer]: A

## Q2. Umami (số liệu truy cập) trong U3

U3 chỉ chèn thẻ script Umami khi cả `UMAMI_WEBSITE_ID` và `UMAMI_SCRIPT_ORIGIN` được cấu hình (PS27, CSP chỉ cho phép đúng nguồn đó). Hiện chưa có Umami nào trong Compose.

A. U3 chỉ đọc hai biến môi trường (mặc định trống: tắt). Việc dựng Umami (container, database, cấu hình Access) thuộc Unit analytics (U9); U3 không thêm dịch vụ nào. (Khuyến nghị)
B. U3 thêm luôn container Umami và bảng riêng trong Compose; thêm 1 dịch vụ và RAM trên VPS dùng chung với Odoo.
X. Other (please specify)

[Answer]: A

## Q3. Giám sát và cảnh báo của web

Guideline đã quy định uptime ngoài VPS (UptimeRobot/Better Stack, miễn phí) cho trang chủ và `/health/ready`, mục tiêu ≥ 99,5% theo 30 ngày. Web thêm sinh log JSON gửi Seq.

A. Không thêm dịch vụ: giữ uptime ngoài VPS với hai URL (`/` và `/health/ready`), thêm hai truy vấn lưu sẵn trong Seq (tỉ lệ `outcome=fallback`/`breaker-open` của `apiFetch` và số 503 của web) kèm tín hiệu cảnh báo qua email của Seq; chốt ngưỡng cảnh báo cụ thể ở `monitoring-design.md`. (Khuyến nghị)
B. Chỉ uptime ngoài VPS, không thêm cảnh báo Seq cho web ở U3 (để Operation).
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifacts?

Các quyết định đã cố định theo mã và tài liệu hiện có (không cần hỏi): web nhận địa chỉ tĩnh `172.30.0.14`; API gọi `http://web:3000/internal/revalidate` trong mạng Compose; `REVALIDATE_SECRET` (≥ 32 ký tự) đặt trong `.env` quyền 600 và GitHub Environment `production`, giá trị thử riêng cho E2E/Lighthouse; rule tunnel `^/internal/` → 404 đã có trong `deploy/README.md`; Cloudflare không cache HTML và không cache `/cv.pdf`; tmpfs `.next/cache` đặt `size=64m`; ảnh API thêm gói gốc cho QuestPDF/SkiaSharp và tệp phông Be Vietnam Pro; probe uptime dùng `/` và `/health/ready`.

Câu trả lời của bạn (đều theo khuyến nghị):

- Tách `ClientAddress__InternalClients` = web (`172.30.0.14`): web được tin khi gửi `CF-Connecting-IP`; lưu lượng dựng trang của web miễn `public-read`; `cv.pdf` đếm theo IP khách bằng `cv-download`; sửa nhỏ mã U2 và thêm test
- Umami: U3 chỉ đọc `UMAMI_WEBSITE_ID` và `UMAMI_SCRIPT_ORIGIN` (mặc định tắt); việc dựng Umami thuộc U9
- Giám sát: uptime ngoài VPS cho `/` và `/health/ready`, thêm truy vấn Seq cho `fallback`/`breaker-open` và 503 của web kèm cảnh báo email

[Answer]: Looks correct
