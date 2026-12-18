# Bolt Plan – U11 Site Branding

Đầu vào: `inception/units-generation/unit-of-work.md`, `unit-of-work-dependency.md`, `unit-of-work-story-map.md`, `inception/contract-design/contract-summary.md`, `inception/domain-design/components.md` và `decisions.md`, `inception/refined-mockups/mockups.md`, `inception/requirements-analysis/requirements.md` và [Q1]–[Q3] trong `delivery-planning-questions.md`.

**Bolt** là một lượt xây một phần của công việc, kết thúc bằng thứ chạy được và kiểm chứng được; ở đây mỗi Bolt đúng bằng một Unit of Work (nhánh `unit/<tên>`, một Pull Request, một checkpoint). **Walking skeleton** là lát cắt mỏng đầu tiên chạy xuyên suốt toàn bộ stack; skeleton của chương trình đã xong ở U1 nên intent này không có skeleton riêng.

## Thứ tự

Chỉ có một Bolt, ứng với Unit duy nhất của intent. Đây là thứ tự topo hợp lệ vì Unit không phụ thuộc Unit nào trong đồ thị của intent (`unit-of-work-dependency.md`).

| Bolt | Unit | Directory | Phụ thuộc | Độ phức tạp |
|---|---|---|---|---|
| 1 | U11 | u11-site-branding | không (U3, U4, U5, U6 đã xong) | M |

## Bolt 1 – U11 u11-site-branding

- **Walking skeleton:** không.
- **Thứ tự lát cắt bên trong (rủi ro trước, [Q2]):**
  1. Lưu và đọc cài đặt: thành phần Branding (SiteSettings, bảng và migration, khóa phiên bản `If-Match`, một bản ghi, kiểm tra hợp lệ), Media (loại chỗ dùng `sitesettings`, truy vấn kích thước, nhánh đọc nơi dùng, migration nới ràng buộc), thẻ cache `branding` ở CacheRefresh và `STATIC_TAGS` của web, endpoint đọc công khai (C11) và ghi (C12), hợp đồng OpenAPI và client sinh lại.
  2. Gói token và năm theme: bảng màu Claude, Ocean, Forest, Violet, Slate cho cả sáng và tối, bộ kiểm tra tương phản tự động cho mọi cặp token (C1 của accessibility-checklist), enum mã theme (C13); theme Claude sinh đúng CSS như trước U11. [Q3: làm sớm]
  3. Public site: đọc C11 có cache gắn thẻ `branding` và `profile`, thời hạn chờ, mặc định khi lỗi và không cache kết quả lỗi; theme ở `<html>` trong layout gốc; header (logo cạnh tên, logo thay tên), footer (bản quyền), favicon. [Q3: làm sớm]
  4. Màn hình Cài đặt giao diện (S1 đến S5): bốn nhóm, một nút Lưu, xem trước, khôi phục từng nhóm, hộp xung đột; logo, theme, bản quyền ở thanh bên, ngăn kéo và trang đăng nhập Admin (S6); thông báo chặn xóa ảnh ở trang Media.
  5. E2E Playwright và chất lượng: luồng đặt logo, đổi theme, bản quyền, khôi phục, xung đột, cài đặt không đọc được; axe và Lighthouse ≥ 95 trên Public site với ma trận 5 theme × 2 chế độ; axe cho S1 và trang đăng nhập; test bảo mật ở mức API.
- **Definition of Done:**
  - Chạy được trên Docker Compose cục bộ: đặt logo, favicon, theme, tên site và bản quyền trong Admin, xem trước, khôi phục từng nhóm, xung đột phiên bản, Public site hiện giá trị mới trong ≤ 10 giây, cài đặt không đọc được thì dùng mặc định, ảnh đang dùng bị chặn xóa.
  - `pwsh -File scripts/verify.ps1` xanh, coverage ≥ 80%; E2E Playwright; test bảo mật ở mức API; Lighthouse ≥ 95 và axe không lỗi nghiêm trọng cho Public site với mọi theme (NFR21) và cho S1, trang đăng nhập (NFR24); PR vào `main` qua `ci.yml`.
  - Theme Claude sinh đúng CSS như trước U11; chưa cấu hình thì giao diện y hệt hiện tại (FR21.3).
  - Đã deploy lên production (qua các stage Operation của intent này), kèm route 4 của Cloudflare Tunnel đã mở rộng thành `^/api/(admin|public/(media|branding))/`, và logo, theme thật đã đặt thử và hiển thị được ở đó. [Q1]
- **Confidence hypothesis:** một bản cài đặt duy nhất do Branding sở hữu đủ để điều khiển giao diện của cả hai site, với cả năm theme đạt Lighthouse ≥ 95 và a11y, và mọi đổi cài đặt hiện trên Public site trong ≤ 10 giây mà không nháy sai theme.
- **Demo dự kiến:** đặt logo và favicon, đổi theme Public site sang Ocean và Admin sang Forest, sửa bản quyền, xem trước, lưu và thấy Public site đổi trong vài giây; mở hai tab để gây xung đột phiên bản; thử xóa ảnh logo đang dùng ở trang Media; ngắt API cài đặt và thấy Public site vẫn hiện bằng giao diện mặc định; mở trang đăng nhập Admin và thấy logo, theme, bản quyền.
- **Điểm dừng của người duyệt:** checkpoint Construction (chạy cục bộ, `verify.ps1` xanh), sau đó checkpoint deploy ở Operation.

## Cách kiểm chứng

Lệnh kiểm chứng ở cấp intent là `pwsh -File scripts/verify.ps1` (kiểm tra Compose, quét secret, build `-warnaserror`, kiểm tra hợp đồng API, test backend, test script, lint, format, typecheck, test UI có coverage, sàn coverage, giới hạn bundle). Test backend dùng Testcontainers nên cần Docker đang chạy. Lighthouse, axe và E2E chạy ở `test.yml` trước khi merge (team.md).

## Sau Bolt (ngoài Construction)

- Deploy lên production, mở rộng route 4 của Tunnel và đặt thử logo, theme thật làm ở Operation.
- Mẫu CV (U12), xác minh bot ở trang chủ (U14), lịch xuất bản và Blog (U7) và đổi mật khẩu (U13) thuộc các Unit khác.

## Assumptions & Open Questions

- Thời gian thực tế của Bolt chưa ước lượng; không có hạn cứng. [assumption]
