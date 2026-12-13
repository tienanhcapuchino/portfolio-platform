# Kế hoạch và câu hỏi Units Generation – U6 Admin Content

Đầu vào: `inception/domain-design/components.md` và `decisions.md` (U6-ADR-001 đến U6-ADR-005), `inception/requirements-analysis/requirements.md`, `inception/user-stories/stories.md` (US1.1–US12.4), `inception/refined-mockups/mockups.md` và `interaction-spec.md`. Chương trình gốc đã chia công việc thành 9 Unit (U1–U9, trong `docs/inception/units-generation/unit-of-work.md`) và U6 `u6-admin-content` là một trong số đó (ghi là loại `ui`, độ phức tạp L, component Content và AdminApp); intent này chỉ thực hiện U6. Các Unit khác đã xong (U1 đến U5) hoặc sẽ có intent riêng (U7 trở đi), nên ở đây chúng chỉ là phụ thuộc đã hoàn thành.

## Kế hoạch đề xuất

- **Số Unit:** một Unit `u6-admin-content`, ID `U6`, khớp tên nhánh `unit/u6-admin-content`.
- **Phụ thuộc:** `depends_on: []` trong intent này, vì U2 (thực thể nội dung), U4 (đăng nhập admin, khung admin) và U5 (Media, đăng ký chỗ dùng ảnh) đã xong và nằm ngoài DAG của intent.
- **Phạm vi Unit:** backend Content (ghi, khóa phiên bản, slug, xuất bản, xóa, dựng và kiểm tra Markdown, endpoint xem trước, đăng ký ảnh), thành phần CacheRefresh, mở rộng chỗ dùng ảnh của Media, hạ tầng giới hạn thân yêu cầu (API, nginx admin, Cloudflare), các màn hình soạn trong AdminApp (A7 đến A13 trong `mockups.md`), và phần dựng Markdown, thông báo thiếu ngôn ngữ trên PublicSite.
- **Thứ tự bên trong Unit:** dependency-first, phần lưu an toàn trước, màn hình sau (scope-document); Delivery Planning chốt thứ tự cụ thể.
- **Walking skeleton:** đã xong ở U1; intent này không phải skeleton. Lát cắt chạy xuyên suốt đầu tiên bên trong U6 do Delivery Planning chốt.

## Q1. [Kiến trúc] Giữ U6 là một Unit duy nhất hay tách thành nhiều Unit nhỏ?

Lý do hỏi: U6 là Unit lớn (L) gồm backend ghi nội dung, màn hình admin và thay đổi nhỏ ở web; tách đôi cho phép duyệt và merge từng phần nhưng thêm một nhánh và một checkpoint.

A. Một Unit `u6-admin-content` (khớp nhánh `unit/u6-admin-content` đã tạo, cách làm của U5, một checkpoint duyệt cuối)
B. Hai Unit: `u6a-content-write` (backend ghi, khóa phiên bản, đăng ký ảnh, làm mới cache, giới hạn body) rồi `u6b-admin-editor` (màn hình soạn, xem trước, bản giữ ở trình duyệt, web), mỗi Unit một nhánh và một checkpoint
X. Other (please specify)

[Answer]: A

## Q2. [Kiến trúc] Loại (kind) của Unit để chọn bộ tài liệu thiết kế ở Construction?

Lý do hỏi: chương trình gốc ghi U6 là `ui`, nhưng U6 có cả phần backend lớn (ghi nội dung, migration, giao dịch, giới hạn body, endpoint xem trước). Loại quyết định Unit có đủ tài liệu thiết kế dịch vụ (mô hình nghiệp vụ, mẫu phi chức năng, hạ tầng) hay bộ rút gọn của giao diện.

A. `service` (đủ bộ tài liệu: có migration, endpoint ghi mới và thay đổi hạ tầng giới hạn body, cộng giao diện admin và web)
B. `ui` (như ghi ở chương trình gốc; bộ tài liệu rút gọn)
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- Q1: Giữ U6 là một Unit duy nhất `u6-admin-content` (ID U6), khớp nhánh `unit/u6-admin-content`, một checkpoint duyệt cuối; không phụ thuộc Unit nào trong intent này.
- Q2: Loại Unit là `service`: có migration, endpoint ghi mới và thay đổi hạ tầng giới hạn body, cộng giao diện admin và web (khác `ui` ghi ở chương trình gốc).

- Looks correct
- Request changes

[Answer]: Looks correct
