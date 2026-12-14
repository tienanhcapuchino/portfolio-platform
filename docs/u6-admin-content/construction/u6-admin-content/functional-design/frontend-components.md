# Frontend Components – u6-admin-content

Đầu vào: `mockups.md`, `interaction-spec.md`, `design-system-mapping.md`, `accessibility-checklist.md` (Refined Mockups), `stories.md`, `contract-summary.md` và `rules.md` (cùng thư mục). Admin dùng Vite, React, shadcn/ui, Tailwind; web dùng Next.js. Tên thành phần là tên logic của thiết kế, không bắt buộc đặt đúng tên khi sinh mã.

## Admin: màn hình danh sách và trình sửa

| Thành phần | Trách nhiệm | Props / state chính | Quy tắc |
|---|---|---|---|
| `ProjectListPage` | Danh sách Dự án phân trang 20 dòng (điều khiển trang `Pagination`, tổng số mục), tab Dự án và Thùng rác, trạng thái trống, đang tải, lỗi kèm Thử lại; `SkillListPage` dùng cùng `Pagination` | danh sách, trang, tab, trạng thái tải | BR13.1, BR13.2, BR3.3 |
| `ProjectEditor` | Trình sửa: slug, ảnh bìa, hai tab ngôn ngữ, tiêu đề, tóm tắt, nội dung, lưu, xuất bản | bản đã tải, version, bản đang soạn, lỗi | BR1.x, BR2.x, BR9.x |
| `LanguageTabs` | Hai tab English và Tiếng Việt, đánh dấu tab chưa đủ | ngôn ngữ chọn, trường thiếu | BR1.3, BR2.1 |
| `SlugField` | Tự sinh từ tiêu đề khi chưa xuất bản, khóa sau lần xuất bản đầu | slug, trạng thái khóa | BR1.4, BR1.5 |
| `PublishDialog` | Chọn ngôn ngữ xuất bản kèm kết quả kiểm tra từng ngôn ngữ (✓ hoặc Thiếu: tóm tắt) | trạng thái từng ngôn ngữ | BR2.1, BR2.2 |
| `MarkdownEditor` | Ô soạn Markdown, nút Chèn ảnh và Chèn thành phần, xem trước cạnh hoặc tab dưới 1024 | nội dung, `errors[]` của xem trước | BR4.x |
| `MarkdownPreview` | Gọi endpoint xem trước có trì hoãn, hiện HTML đã làm sạch và lỗi tại vị trí | html, errors | BR4.3, BR4.5 |
| `ComponentPicker` | Danh sách ba thành phần note, warning, figure để chèn | - | BR4.4 |
| `MediaPickerDialog` | Chọn ảnh từ thư viện (chỉ ảnh của Media), không nhận URL ngoài | ảnh chọn | BR4.7, BR4.8 |
| `TrashRow` | Dòng Dự án đã xóa: tên, ngày xóa, Khôi phục, Xóa hẳn | Dự án | BR3.3 |
| `ConfirmPermanentDeleteDialog` | Hộp xác nhận nói rõ không hoàn tác (Dự án, Kinh nghiệm, Kỹ năng) | mục, đang xử lý | BR3.4, BR6.3, BR7.2 |
| `ProfilePage` | Hồ sơ: họ tên, tiêu đề ngắn, tóm tắt, ảnh đại diện, liên kết; không tạo, không xóa | bản đã tải, version | BR5.x |
| `ExperienceListPage` | Danh sách Kinh nghiệm, kéo thả và nút lên xuống bằng bàn phím | danh sách, thứ tự | BR6.4, BR14.5 |
| `ExperienceDialog` | Tạo và sửa: loại, tổ chức, vai trò, tháng, mô tả, thành tích, hai tab ngôn ngữ | bản đang soạn | BR6.1 |
| `SkillListPage`, `SkillDialog` | Danh sách và hộp Kỹ năng (tên, nhóm, hai tab ngôn ngữ); không kéo thả | danh sách | BR7.x |
| `SitePageListPage`, `SitePageEditor` | Trang chính sách có sẵn: chỉ sửa, slug chỉ đọc, xuất bản theo ngôn ngữ | trang, version | BR8.x |
| `ConflictPanel` | Bản đang soạn cạnh bản mới, Tải bản mới hoặc Sao chép chữ đang soạn, thông báo cho trình đọc màn hình | bản đang soạn, `current` | BR9.3, BR9.4 |
| `DraftRestoreBanner` | Báo có bản giữ ở trình duyệt, Khôi phục hoặc Bỏ; khôi phục với version đã đổi thì mở ConflictPanel | bản giữ | BR11.1, BR11.4 |
| `useLocalDraft` | Giữ chữ theo từng nội dung ở bộ nhớ trình duyệt, hết hạn 7 ngày, xóa khi lưu hoặc xóa hẳn; chỉ chữ nội dung và version | khóa nội dung, văn bản | BR11.x |
| `ProjectRowMenu` | Menu thao tác trên dòng Dự án: Sửa, Xuất bản, Gỡ xuất bản, Xóa; hỗ trợ bàn phím | Dự án | BR2.x, BR3.1, BR14.5 |
| `ProfileLinksEditor` | Sửa danh sách liên kết Hồ sơ (loại, nhãn, địa chỉ, thứ tự), kiểm tra mailto và http hoặc https | danh sách liên kết | BR5.5 |
| `MediaInUseMessage` | Thông báo chặn xóa ảnh ở màn hình Media (mockup A3b-U6) nêu nội dung đang dùng gộp theo nội dung, cả Dự án thùng rác, trang chính sách và Hồ sơ; thay đổi trên màn hình U5 | `usages` | BR10.4 |
| `SaveStatus` | Chưa lưu, đang lưu, đã lưu kèm câu trang public cập nhật trong vài giây, lỗi kèm Thử lại | trạng thái | BR12.1 |

## Luồng tương tác

- Lưu nhận 409 `version_conflict`: giữ chữ, mở `ConflictPanel` với `current` của lỗi; lỗi 409 `project_deleted` đưa về danh sách kèm thông báo (BR9.3, BR3.1).
- Lưu nhận 422: hiện lỗi dưới từng ô theo `field` và `language`; lỗi Markdown hiện vị trí dòng và cột trong ô soạn (BR1.2, BR4.6).
- Lưu nhận 413: hiện thông báo nội dung quá lớn theo ngôn ngữ admin, giữ chữ (BR14.1).
- Lưu nhận 401: giữ chữ vào bản giữ ở trình duyệt, báo trong `role="alert"` và đưa tới đăng nhập (BR11.1).
- Mọi thông báo theo ngôn ngữ giao diện admin, một ngôn ngữ tại một thời điểm; trình đọc màn hình đọc qua vùng `aria-live` hoặc `role="alert"` mà không dời focus (BR13.3, BR14.5).
- Hộp thoại: `role="dialog"` có tên, khóa focus, Esc đóng (hỏi xác nhận nếu có chữ chưa lưu), trả focus về nút gọi (BR14.5).

## Tích hợp API

- Dùng client TypeScript sinh từ OpenAPI (`packages/api-client`); không gọi tay đường dẫn. Mọi ghi có `If-Match` là version đã đọc; đổi thứ tự gửi `items: [{id, version}]` (BR9.1, BR6.4).
- Xem trước gọi `POST /api/admin/content/preview` và luôn nhận 200 kèm `html` và `errors[]` (BR4.5).
- Chọn ảnh dùng danh sách ảnh của U5; đặt ảnh bìa từ thư viện ảnh vẫn qua endpoint của U5 (BR10.3).

## Web công khai

- Dựng Markdown bằng bộ dựng hiện có của Next.js đọc cùng tệp danh sách cho phép với Content, thêm ba thành phần note, warning, figure; chạy bộ mẫu chung trong test (BR4.1, BR4.4).
- Trang thiếu ngôn ngữ hiện thông báo bản này chưa có kèm liên kết sang ngôn ngữ đang có, dùng `availableLanguages` của API; trang chính sách chưa xuất bản cũng hiện thông báo thay vì 404; slug giữ nguyên khi đổi ngôn ngữ (BR2.4, BR2.5).
- Trang đọc nội dung theo thẻ bộ nhớ đệm của hợp đồng để làm mới trong 10 giây; không hiển thị nội dung nháp hay thùng rác (BR12.1, BR2.6).

## Kiểm tra form

- Trường bắt buộc và độ dài kiểm tra ở giao diện theo cùng số với BR1.2, BR5.2, BR6.1, BR7.1; máy chủ vẫn là nơi quyết định cuối cùng.
- Tab ngôn ngữ chưa đủ trường bắt buộc hiện dấu cảnh báo kèm văn bản, không chỉ màu.
- Tháng kết thúc không trước tháng bắt đầu; để trống nghĩa là Hiện tại (BR6.1).
- Liên kết Hồ sơ kiểm tra email dùng mailto, loại khác dùng http hoặc https (BR5.5).

## Sources

- `inception/refined-mockups/` (A7 đến A9d, A13)
- `inception/user-stories/stories.md` (US1.1 đến US12.4)
- `inception/contract-design/contract-summary.md`
- `rules.md` cùng thư mục

## Assumptions & Open Questions

None.
