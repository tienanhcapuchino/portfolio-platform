# NFR Design – u4-admin-shell – câu hỏi

Đã chốt từ NFR Requirements (không hỏi lại): Turnstile ở bước 1, fail-closed, hết hạn 5 giây không thử lại, tối đa 20 lời gọi `siteverify` đồng thời; tự viết toast, ngăn kéo và nút sáng/tối; CSP chỉ nới cho Cloudflare; E2E gọi `siteverify` thật; Lighthouse L1 admin chỉ Accessibility với `challenges.cloudflare.com` bị chặn. Ba điểm thiết kế cần bạn quyết:

## Q1. [Chỗ đặt kiểm Turnstile trong API] Trong hàm xử lý `login` hay bộ lọc endpoint riêng

- A. Gọi trực tiếp trong `LoginAsync`, sau kiểm đầu vào và trước `identity.LoginAsync`: mọi kiểm tra đầu vào của `login` đã nằm trong hàm này nên thứ tự dễ đọc và dễ test; không thêm lớp
- B. Bộ lọc endpoint (`AddEndpointFilter`) chạy sau `AdminRequestFilter`: tách khỏi logic, nhưng bộ lọc phải đọc lại thân request (đã đọc trong hàm) và thứ tự với kiểm đầu vào bị tách rời
- X. Other (please specify)

[Answer]: A. Trong LoginAsync.

## Q2. [Vượt 20 lời gọi `siteverify` đồng thời] Request thứ 21 làm gì

- A. Từ chối ngay như một lần thất bại (`403 turnstile_failed`, ghi cảnh báo): không giữ kết nối, đơn giản; chủ site chỉ cần bấm thử lại
- B. Chờ tối đa một giây để có chỗ rồi mới từ chối: ít từ chối oan hơn khi tải nhích lên, nhưng giữ kết nối thêm và phức tạp hơn
- X. Other (please specify)

[Answer]: A. Tu choi ngay (403 turnstile_failed, ghi canh bao).

## Q3. [Cho dịch vụ Lighthouse tới được admin] Cách nối mạng trong Compose test

Dịch vụ `lighthouse` hiện chạy `network_mode: service:web` nên không thấy `admin`.

- A. Cho `lighthouse` vào cùng mạng Compose với `admin` (bỏ `network_mode: service:web` cho dịch vụ đó và đặt URL theo tên dịch vụ): rõ ràng, nhưng phải kiểm lại cách 5 trang web đang được đo
- B. Thêm một dịch vụ đo thứ hai chỉ cho admin (`network_mode: service:admin`): không đụng phép đo hiện có, thêm một dịch vụ trong Compose test
- X. Other (please specify)

[Answer]: A. Doi mang dich vu lighthouse sang cung mang Compose voi admin.

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
