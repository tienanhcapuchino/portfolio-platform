# User Stories Assessment – U6 Admin Content

## Sources

- [desc] Initial description: "bắt đầu U6 u6-admin-content"
- [scope] Workflow-selected scope: `feature`.
- `inception/requirements-analysis/requirements.md` (FR6A–FR6H, NFR17–NFR20, Q1–Q15)

## Decision

**Execute.**

## Rationale

U6 là phần có người dùng trực tiếp: chủ site dùng màn hình admin để tạo, sửa, xuất bản và xóa năm loại nội dung song ngữ; khách truy cập là người nhìn thấy kết quả trên site công khai. Yêu cầu có nhiều luật nghiệp vụ phức tạp (slug khóa sau lần xuất bản đầu, chống ghi đè bằng số phiên bản, xung đột hai tab, đăng ký ảnh đang dùng, giữ bản nháp ở trình duyệt). Các luật này cần tiêu chí chấp nhận cụ thể theo Given/When/Then để kiểm thử được.

## Factors considered

- **Loại dự án**: tính năng mới (scope `feature`) trên nền đã chạy production.
- **Phạm vi hướng người dùng**: có (màn hình danh sách, trình sửa, hộp thoại xác nhận, thông báo xung đột).
- **Độ phức tạp**: lớn (size L), nhiều luật nghiệp vụ và nhiều trường hợp biên.
- **Số persona**: một người vận hành (chủ site) và một người xem (khách truy cập).

## Where stories add the most value

- Điều kiện xuất bản và slug (FR6A, FR6C): ca đạt và không đạt phải kiểm thử được cho từng loại nội dung.
- Chống ghi đè và xung đột (FR6B, FR6G): chuỗi thao tác của chủ site khi lưu bị từ chối.
- Nội dung hiện trên site trong ≤ 10 giây (FR6H, NFR2): kết quả nhìn thấy được từ phía khách truy cập.
