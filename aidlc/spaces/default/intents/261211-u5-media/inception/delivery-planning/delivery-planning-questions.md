# Câu hỏi Delivery Planning – U5 Media

Đầu vào: `inception/units-generation/unit-of-work.md`, `unit-of-work-dependency.md`, `unit-of-work-story-map.md`, `inception/contract-design/contract-summary.md`, `inception/user-stories/stories.md`, `inception/domain-design/components.md`, `inception/refined-mockups/mockups.md`, `inception/requirements-analysis/requirements.md` và các quyết định trước đó. **Bolt** là một lượt xây một phần công việc, kết thúc bằng thứ chạy được và kiểm chứng được; ở đây mỗi Bolt đúng bằng một Unit of Work (nhánh `unit/<tên>`, một Pull Request, một checkpoint). Kế hoạch chương trình ở `docs/inception/delivery-planning/bolt-plan.md` đã đặt U5 là Bolt 6; intent này chỉ lập kế hoạch cho Bolt đó.

## Đã chốt từ trước (không hỏi lại)

- **Thứ tự và độ lớn:** một Unit, một Bolt; "rủi ro trước" (scope-document, units-generation Q1).
- **Chạy tuần tự:** unit-major, serial; một người làm (team-practices, Q3 Intent Capture).
- **Người làm:** `aidlc-developer-agent` (AI) cùng chủ site duyệt; không có Team Formation.
- **Điều bị chặn từ bên ngoài:** route hostname media do chủ site tạo khi deploy (feasibility Q2); đo RAM thật của RustFS trước khi mở (feasibility Q3); rủi ro mất ảnh vì chưa có sao lưu ngoài VPS đã chấp nhận (feasibility Q1).
- **Lối thoát:** nếu RustFS lỗi nặng thì đổi sang Garage hoặc R2 bằng cách đổi endpoint (feasibility Q4).
- **Khung xương (walking skeleton):** lát cắt mỏng đầu tiên chạy xuyên suốt toàn stack đã xong ở U1. Với U5, lát cắt đầu tiên bên trong Bolt là tải một ảnh lên RustFS và mở được qua đường dẫn công khai (rủi ro trước); các lát sau thêm chỗ dùng, màn hình admin, ảnh bìa.

## Q1. [Giao hàng] Bolt U5 coi là "xong" ở mức nào để bạn duyệt checkpoint?

A. Chạy được trên Docker Compose cục bộ: tải ảnh lên, ảnh phục vụ qua đường dẫn công khai, đặt ảnh bìa dự án và thấy ảnh ở thẻ và trang chi tiết, xóa ảnh đang dùng bị chặn, gỡ ảnh bìa rồi xóa được; `pwsh -File scripts/verify.ps1` xanh. Việc deploy thật lên production làm ở giai đoạn Operation
B. Như A, cộng cả deploy lên production và tải thử một ảnh thật ngay trong Bolt này
X. Other (please specify)

[Answer]: B

## Q2. [Giao hàng] RAM của RustFS đo vào lúc nào?

A. Đo trong Bolt bằng Compose cục bộ (`docker stats` khi tải ảnh) và ghi kết quả; đo lại trên VPS khi deploy ở Operation trước khi mở cho dùng
B. Chỉ đo trên VPS khi deploy
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- Q1: Bolt U5 chỉ coi là xong khi đã chạy được trên Docker Compose cục bộ (checkpoint Construction, `verify.ps1` xanh) và đã deploy lên production với một ảnh thật tải lên và hiển thị được; phần deploy thực hiện qua các stage Operation của chính intent này.
- Q2: Đo RAM của RustFS cục bộ trong Bolt (ghi kết quả), rồi đo lại trên VPS khi deploy trước khi mở cho dùng.

- Looks correct
- Request changes

[Answer]: Looks correct
