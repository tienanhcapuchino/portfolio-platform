# Kế hoạch và câu hỏi Units Generation – U5 Media

Đầu vào: `inception/domain-design/components.md` và `decisions.md` (ADR-001 đến ADR-005), `inception/requirements-analysis/requirements.md`, `inception/user-stories/stories.md` (US7.1–US7.7), `inception/refined-mockups/mockups.md` và `interaction-spec.md`. Chương trình gốc đã chia công việc thành 9 Unit (U1–U9, trong `docs/inception/units-generation/unit-of-work.md`) và U5 `u5-media` là một trong số đó; intent này chỉ thực hiện U5. Các Unit khác đã hoặc sẽ có intent riêng, nên ở đây chúng chỉ là phụ thuộc đã hoàn thành.

## Kế hoạch đề xuất

- **Số Unit:** một Unit `u5-media`, ID `U5`, khớp tên nhánh `unit/u5-media`.
- **Phụ thuộc:** `depends_on: []` trong intent này, vì U2 (nội dung dự án, `CoverMediaId`) và U4 (đăng nhập admin, chính sách `RequireAdmin`) đã xong và nằm ngoài DAG của intent.
- **Phạm vi Unit:** backend Media (kiểm tra, xử lý, lưu RustFS, chỗ dùng), backend Content (đặt, gỡ ảnh bìa), hạ tầng RustFS trong Compose, màn hình Media và hộp thoại trong admin, ảnh bìa ở web.
- **Thứ tự bên trong Unit:** rủi ro trước (kho ảnh qua RustFS chạy được trước, rồi theo dõi chỗ dùng, màn hình admin, ảnh bìa), do Delivery Planning chốt.

## Q1. [Kiến trúc] Giữ U5 là một Unit duy nhất hay tách thành nhiều Unit nhỏ?

A. Một Unit `u5-media` (khớp nhánh `unit/u5-media`, cách làm của U4 và U8, một checkpoint duyệt cuối)
B. Hai Unit: `u5a-media-storage` (backend, RustFS, theo dõi chỗ dùng) rồi `u5b-media-admin` (màn hình Media, ảnh bìa, web), mỗi Unit một nhánh và một checkpoint
X. Other (please specify)

[Answer]: A

## Q2. [Kiến trúc] Loại (kind) của Unit để chọn bộ tài liệu thiết kế ở Construction?

A. `service` (đầy đủ: dịch vụ triển khai được, có hạ tầng RustFS mới, cộng giao diện admin và web)
B. `ui`
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- Q1: Giữ U5 là một Unit duy nhất `u5-media` (ID U5), khớp nhánh `unit/u5-media`, một checkpoint duyệt cuối; không phụ thuộc Unit nào trong intent này.
- Q2: Loại Unit là `service`: dịch vụ triển khai được, có hạ tầng RustFS mới, cộng giao diện admin và web.

- Looks correct
- Request changes

[Answer]: Looks correct
