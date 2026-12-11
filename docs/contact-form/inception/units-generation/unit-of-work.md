# Unit of Work – U8 Liên hệ

Căn cứ: `requirements.md` (FR1–FR4, NFR1–NFR10), `stories.md` (US1.1–US4.1), `mockups.md`, `interaction-spec.md`, `units-generation-questions.md` ([Q1] chia ba Unit theo lát cắt dọc; [Q2] một nhánh và một Pull Request cho cả intent). Component `Contact` đã duyệt ở `docs/inception/domain-design/components.md` (Domain Design bỏ qua). Mã `U1`–`U3` dưới đây chỉ có nghĩa trong intent `261211-contact-form`; chúng không phải mã U1–U10 của chương trình lớn (U8 liên hệ là Bolt 5 ở đó).

## Bảng Unit

| Unit ID | Directory | Kind | Độ phức tạp |
|---|---|---|---|
| U1 | `u1-contact-api` | service | L |
| U2 | `u2-admin-inbox` | không gán (vừa dựng endpoint máy chủ vừa dựng giao diện, nên nhận đủ bộ tài liệu thiết kế) | M |
| U3 | `u3-contact-page` | ui | M |

## U1 – `u1-contact-api` (service)

- **Mô tả:** phần máy chủ nhận và lưu tin liên hệ, chống lạm dụng, tự xóa dữ liệu và công bố hợp đồng API.
- **Ranh giới và trách nhiệm:**
  - endpoint công khai `POST /api/public/contact`: giới hạn body 32 KB, kiểm tra hợp lệ, honeypot, xác minh Turnstile ở máy chủ, giới hạn tần suất 3 yêu cầu mỗi giờ mỗi IP, thứ tự xử lý theo FR2.4a, cờ `FEATURE_CONTACT`, mã lỗi riêng (FR2.1–FR2.8);
  - thực thể `ContactMessage` và migration tương thích ngược; hash SHA-256 kèm salt riêng cho từng tin, không lưu IP thô (FR2.5, FR3.1, NFR7);
  - tác vụ nền hằng ngày xóa tin quá 6 tháng lịch (FR3.2, FR3.3);
  - mã lỗi mới trong danh sách chung, OpenAPI và client sinh ra (FR2.8);
  - không ghi tên, email, nội dung hay IP vào log (NFR1).
- **Mô hình triển khai:** nhúng trong container API hiện có (không thêm dịch vụ, không publish port).
- **Ghi chú và ràng buộc:** API chưa có tác vụ nền; container API chỉ đọc; policy giới hạn tần suất mới phải khai báo trong cấu hình; Turnstile chỉ bắt buộc khóa khi tính năng liên hệ bật.
- **Cấu hình phía máy chủ cho môi trường test (U1 sở hữu):** U1 làm cho các thiết lập sau cấu hình được qua biến môi trường: nguồn IP tin cậy, hạn mức tần suất và khóa Turnstile (khóa test của Cloudflare); mặc định production giữ đúng 3 yêu cầu mỗi giờ (FR2.4). Việc đặt các giá trị đó vào `docker-compose.e2e.yml` và môi trường Lighthouse thuộc U3 (xem bên dưới).
- **Hợp đồng (U1 và U2):** U1 sở hữu entry hợp đồng của endpoint công khai và mã lỗi của nó; U2 sở hữu entry hợp đồng của các endpoint admin của inbox và mã lỗi của chúng. Cả hai chạy `scripts/update-contract.ps1` để sinh lại `openapi/portfolio-api.json`, `schema.d.ts` và danh sách mã lỗi chung; các file sinh ra không sửa tay. Quy tắc gộp: nếu hai Unit được làm trong hai bản sao riêng (do Delivery Planning quyết định), Unit nào gộp sau phải chạy lại `scripts/update-contract.ps1` trên kết quả đã gộp thay vì gộp tay các file sinh ra, rồi chạy kiểm tra hợp đồng của `verify.ps1`; khi các Unit làm lần lượt trên cùng cây làm việc thì chỉ cần chạy lại sau mỗi lần đổi hợp đồng.
- **Không thuộc Unit này:** màn hình (U2, U3).

## U2 – `u2-admin-inbox` (không gán kind)

- **Mô tả:** inbox cho chủ site trong trang admin.
- **Ranh giới và trách nhiệm:**
  - endpoint admin của inbox: danh sách phân trang 20 tin mới nhất trước, chi tiết, đánh dấu đã đọc và chưa đọc, xóa vĩnh viễn, đếm tin chưa đọc; dùng chung bảo vệ nhóm admin (FR4.1–FR4.7);
  - màn Tin nhắn (A4) ở hai bố cục theo breakpoint 1024 px (hai khung và hai bước), `MessageList`, `MessageDetail`, `DeleteMessageDialog`, mục Tin nhắn trong sidebar kèm `UnreadBadge` (kể cả trên nút mở ngăn dưới 1024 px), ghi chú tin tự xóa sau 6 tháng;
  - nội dung tin hiển thị chữ thuần; mọi trạng thái trống, tải, lỗi; toast lỗi không tự ẩn;
  - không ghi tên, email, nội dung tin hay IP vào log khi phục vụ các endpoint admin (NFR1);
  - test E2E và axe cho màn Tin nhắn, kèm dữ liệu tin mẫu (seed) cho E2E của U2 do U2 tự tạo, không dựa vào U3.
- **Mô hình triển khai:** endpoint trong container API hiện có và màn hình trong ứng dụng admin hiện có.
- **Ghi chú và ràng buộc:** cần mục "Tin nhắn" mờ đã có sẵn trong sidebar admin; admin chưa có mẫu trang danh sách và chi tiết hay phân trang; phụ thuộc thực thể và hợp đồng của U1.

## U3 – `u3-contact-page` (ui)

- **Mô tả:** trang công khai `/contact` và lối vào.
- **Ranh giới và trách nhiệm:**
  - trang `/contact` (P7) song ngữ: `ContactForm`, `TurnstileField` (Managed), ô honeypot ẩn, toast, bộ đếm ký tự, ghi chú quyền riêng tư;
  - mục Liên hệ trên điều hướng và nút "Liên hệ với tôi" ở trang chủ và trang CV; cờ `FEATURE_CONTACT` (tắt thì 404 và ẩn lối vào); `/contact` vào sitemap;
  - CSP của web cho phép đúng `https://challenges.cloudflare.com` cho script và frame (NFR3);
  - ghi chú quyền riêng tư dưới form kèm liên kết tới trang `/privacy` đã có (AC1.2.7);
  - biến môi trường của container web cho khóa công khai (site key) của Turnstile;
  - đường đi từ trình duyệt tới API: ở production tunnel đưa `/api/public/*` thẳng tới API (không đổi); ở E2E và Lighthouse bật proxy công khai của web (`PROXY_PUBLIC_API`) để `POST /api/public/contact` tới được API;
  - đặt cấu hình test vào `docker-compose.e2e.yml` và môi trường Lighthouse: khóa Turnstile test, nguồn IP tin cậy giả lập, hạn mức nâng cao hoặc đặt lại được (các thiết lập do U1 làm cấu hình được);
  - test cookie chỉ có cookie Turnstile (NFR9); Lighthouse ≥ 95 và axe cho `/contact`;
  - E2E luồng gửi thành công, lỗi trường, Turnstile test key và các thông báo lỗi.
- **Mô hình triển khai:** trong ứng dụng web hiện có.
- **Ghi chú và ràng buộc:** web đã có sẵn cờ `FEATURE_CONTACT`, mục Contact trong dock và nút "Contact me" ở hero nhưng chưa có route `/contact`; gọi API qua client sinh từ hợp đồng của U1.

## Quy ước chung

- Một nhánh và một Pull Request cho cả intent [Q2]. Đây là quyết định của chủ dự án cho intent này và khác quy ước `team.md` (mỗi Unit một nhánh `unit/<tên>`); vì chỉ có một nhánh, không có nhiều bản sao riêng cần gộp lại.
- Mọi Unit tuân thủ `verify.ps1` xanh, độ phủ ≥ 80% cho code mới và quy tắc của dự án.

## Sources

- `requirements.md`, `stories.md`, `mockups.md`, `interaction-spec.md`, `units-generation-questions.md` Q1–Q2, `docs/inception/domain-design/components.md`, `codekb` (lần quét 11/12/2026)

## Assumptions & Open Questions

None.
