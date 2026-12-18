# Câu hỏi Delivery Planning – U11 Site Branding

Đầu vào: `inception/units-generation/unit-of-work.md`, `unit-of-work-dependency.md`, `unit-of-work-story-map.md`, `inception/contract-design/contract-summary.md`, `inception/domain-design/components.md` và `decisions.md`, `inception/refined-mockups/mockups.md`, `inception/requirements-analysis/requirements.md` và `team.md`/`project.md`.

## Đã chốt từ trước (không hỏi lại)

- **Số Bolt và độ lớn:** một Unit `u11-site-branding`, một Bolt (units-generation Q1). **Bolt** là một lượt xây một phần công việc, kết thúc bằng thứ chạy được và kiểm chứng được.
- **Chạy tuần tự:** unit-major, serial; một người làm (team-practices).
- **Người làm:** `aidlc-developer-agent` (AI) cùng chủ site duyệt; không có Team Formation.
- **Khung xương (walking skeleton):** lát cắt mỏng đầu tiên chạy xuyên suốt toàn stack đã xong ở U1; intent này không có skeleton riêng.
- **Phụ thuộc đã xong:** U3, U4, U5, U6; không có Unit nào khác trong đồ thị của intent.
- **Điều kiện chặn từ các stage trước:** Functional Design chốt OQ-U11-1, 2, 3, 5, 7; NFR Requirements chốt thời hạn chờ, cache và giới hạn tần suất của endpoint đọc công khai; Code Generation chốt bảng màu (OQ-U11-4); việc mở rộng route 4 của Cloudflare Tunnel là của chủ dự án trước lần deploy (contract-summary C11).

## Q1. [Giao hàng] Bolt U11 coi là "xong" ở mức nào để bạn duyệt checkpoint?

A. Chạy được trên Docker Compose cục bộ: đặt logo, favicon, theme, tên site và bản quyền trong Admin, xem trước, khôi phục từng nhóm, xung đột phiên bản, Public site hiện giá trị mới, cài đặt không đọc được thì dùng mặc định, E2E và Lighthouse xanh; deploy thật làm ở một bước Operation riêng
B. Như A, cộng cả deploy lên production (kèm mở rộng route 4 của Tunnel) và đặt thử logo, theme thật ngay trong Bolt này
X. Other (please specify)

[Answer]: B

## Q2. [Giao hàng] Thứ tự các lát cắt bên trong Bolt U11 theo cách nào?

A. Rủi ro trước: (1) lưu và đọc cài đặt: Branding, bảng và migration, khóa phiên bản, đăng ký ảnh ở Media, thẻ cache `branding`, endpoint đọc công khai; (2) gói token và năm theme kèm kiểm tra tương phản tự động; (3) Public site: header, footer, theme ở `<html>`, favicon, mặc định khi lỗi; (4) màn hình Cài đặt, hộp xung đột, xem trước, logo và bản quyền ở thanh bên và trang đăng nhập Admin; (5) E2E, Lighthouse và axe ma trận 5 theme
B. Theo từng nhóm xuyên suốt từ API tới màn hình: Theme trước (đụng cả token, Public site và Admin), rồi Logo và Favicon, rồi Bản quyền và Tên site
C. Backend xong hết (lưu, đọc, Media, cache) rồi mới làm màn hình Admin và Public site
X. Other (please specify)

[Answer]: A

## Q3. [Giao hàng] Điều bạn lo nhất về Bolt này, để làm sớm?

A. Một trong năm theme làm tụt Lighthouse hoặc a11y của Public site (độ tương phản, vòng focus), hoặc nháy sai theme khi tải trang
B. Đổi cài đặt xong Public site không hiện trong ≤ 10 giây (mất tín hiệu làm mới cache, thẻ `branding` chưa có ở web, route Tunnel còn thiếu)
C. Ghi đè dữ liệu khi hai tab cùng lưu cài đặt, hoặc ảnh logo bị xóa khi đang dùng
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- Q1: Bolt U11 chỉ coi là xong khi đã chạy được trên Docker Compose cục bộ (checkpoint Construction, `verify.ps1` xanh) và đã deploy lên production, kèm mở rộng route 4 của Tunnel, với logo và theme thật đặt thử và hiển thị được.
- Q2: Thứ tự lát cắt bên trong Bolt theo rủi ro trước: (1) lưu và đọc cài đặt, Media, thẻ cache, endpoint công khai; (2) gói token, năm theme và kiểm tra tương phản tự động; (3) Public site; (4) màn hình Cài đặt và giao diện Admin; (5) E2E, Lighthouse, axe ma trận năm theme.
- Q3: Điều lo nhất là một theme làm tụt Lighthouse hoặc a11y của Public site, hoặc nháy sai theme, nên bộ kiểm tra tương phản tự động và việc đặt theme ở `<html>` làm ngay ở lát cắt 2 và 3, trước màn hình Admin.

- Looks correct
- Request changes

[Answer]: Looks correct
