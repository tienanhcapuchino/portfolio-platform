# Code Summary – u2-admin-inbox

## Đã làm

### Backend
- Chỉ mục một phần `ix_contact_messages_unread` (`received_at`, `WHERE read_at IS NULL`), tên riêng; chỉ mục `received_at` giữ nguyên đầy đủ. Migration `20261211085716_AddContactMessageUnreadIndex` chỉ tạo chỉ mục.
- `IContactInboxStore` và `ContactInboxStore`: danh sách, tổng, đếm chưa đọc, chi tiết, đánh dấu (đặt `updated_at` vì cập nhật hàng loạt không qua interceptor), xóa; không đọc `ip_hash`, `ip_salt`.
- `ContactInboxService`: phân trang 20 tin, đọc tham số `page`, cắt trích đoạn.
- `InboxEndpoints`: 6 endpoint theo hợp đồng C2; lỗi DB trả 503 `storage_unavailable`; log xóa gồm mã tin và kết quả (`deleted`, `not_found`, `failed`). Hợp đồng và client đã sinh lại.
- `seed-sample`: thêm 23 tin giả (5 chưa đọc, tin mới nhất có chuỗi giống HTML), trong cùng giao dịch với nội dung mẫu; `--scale` không tạo tin.

### Admin
- Route `/messages` và `/messages/:id` trong một khung chung; mục Tin nhắn thành liên kết; `UnreadBadge` ở sidebar và nút mở sidebar.
- `MessagesScreen`, `MessageList`, `MessageDetail`, `DeleteMessageDialog` (phần tử `dialog`), hai bố cục theo 1024 px; chữ vi và en.
- `AuthProvider.sessionGuard()`: kết thúc đúng phiên đã mở khi gọi API trả 401; nhiều 401 chỉ một toast; 401 muộn của phiên cũ bị bỏ qua; 5xx không kết thúc phiên.
- Toast lỗi (`persistent`) không tự ẩn và thay toast lỗi cũ.

## Quyết định chính và điểm làm rõ
- Truy vấn danh sách chọn 20 mã tin trước, rồi mới đọc các dòng đó, nên không đọc nội dung của dòng bị bỏ qua. Nội dung đầy đủ được đọc cho đúng 20 dòng của trang để cắt trích đoạn đúng BR2.3 (thiết kế ghi "phần đầu của body").
- Trích đoạn đếm theo code point và không cắt đôi một cụm ký tự (chữ có dấu dạng tổ hợp, emoji ghép).
- Số trang rất lớn trả danh sách rỗng, không tràn số. `page` rỗng hoặc lặp trả 422.
- Nhóm `/api/admin` được tách thành `MapAdminGroup()` để hai module dùng chung cùng cấu hình.
- `t()` của admin thay giá trị bằng hàm, để tên người gửi chứa `$&` không bị diễn giải.

## Test của Unit trước đã sửa
- `ContactSchemaTests`: danh sách chỉ mục thêm `ix_contact_messages_unread`.
- `u4-shell.test.tsx`: 7 mục mờ và 1 liên kết Tin nhắn.
- `__tests__/support/server.ts`: handler mặc định cho số tin chưa đọc.

## Test
- Mới: unit (`Portfolio.UnitTests/Inbox`), tích hợp (`Portfolio.IntegrationTests/Inbox`), Vitest (`apps/admin/src/__tests__/inbox`), Playwright `admin-u5-inbox.spec.ts` (project `admin-inbox`, chạy sau chuỗi khóa tài khoản).
- NFR5.2, NFR5.3 (10 000 tin, sau `ANALYZE`): trang đầu và trang giữa dùng `ix_contact_messages_received_at`, đếm chưa đọc dùng `ix_contact_messages_unread`; p95 đo được khoảng 3 ms.
- `pwsh -File scripts/verify.ps1` ngày 2026-12-11: `verify passed`. Backend 561 test đơn vị và 404 test tích hợp; admin 234 test; web 433 test.
- Độ phủ dòng: backend 94,83%; module đăng nhập backend 94,72% (sàn 90%); web 98,21%; admin 96,61%. Gói admin 116,4 KB (giới hạn 250 KB).

## Đã viết nhưng chưa chạy
- `tests/e2e/specs/admin-u5-inbox.spec.ts`: chỉ kiểm tra kiểu, lint, format và `playwright test --list`. Chưa chạy qua `scripts/e2e.ps1` vì script này nạp dữ liệu mẫu, tạo tài khoản và chạy `reset-admin-2fa` trên database dev cục bộ của chủ dự án. Vì vậy axe, hành vi Esc và focus của `dialog` trên trình duyệt thật, và hai bố cục thật chưa được kiểm chứng.

## Phát hiện ngoài phạm vi (không sửa)
- `tests/e2e/playwright.config.ts` không có project nào khớp `admin-u4-*.spec.ts`, nên các spec đó không chạy.
- Từ màn Tin nhắn không có liên kết về trang chủ admin (sidebar không có mục trang chủ).

## Khác kế hoạch
- Không spec admin cũ nào cần sửa vì thay đổi sidebar.
