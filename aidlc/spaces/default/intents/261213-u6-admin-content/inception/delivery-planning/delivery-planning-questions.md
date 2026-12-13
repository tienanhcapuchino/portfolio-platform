# Câu hỏi Delivery Planning – U6 Admin Content

Đầu vào: `inception/units-generation/unit-of-work.md`, `unit-of-work-dependency.md`, `unit-of-work-story-map.md`, `inception/contract-design/contract-summary.md`, `inception/user-stories/stories.md`, `inception/domain-design/components.md`, `inception/refined-mockups/mockups.md`, `inception/requirements-analysis/requirements.md` và các quyết định trước đó. **Bolt** là một lượt xây một phần công việc, kết thúc bằng thứ chạy được và kiểm chứng được; ở đây mỗi Bolt đúng bằng một Unit of Work (nhánh `unit/<tên>`, một Pull Request, một checkpoint). Kế hoạch chương trình ở `docs/inception/delivery-planning/bolt-plan.md` đã đặt U6 là một Bolt; intent này chỉ lập kế hoạch cho Bolt đó.

## Đã chốt từ trước (không hỏi lại)

- **Số Bolt và độ lớn:** một Unit `u6-admin-content`, một Bolt (units-generation Q1).
- **Chạy tuần tự:** unit-major, serial; một người làm (team-practices, Q3 Intent Capture).
- **Người làm:** `aidlc-developer-agent` (AI) cùng chủ site duyệt; không có Team Formation.
- **Khung xương (walking skeleton):** lát cắt mỏng đầu tiên chạy xuyên suốt toàn stack đã xong ở U1; intent này không có skeleton riêng.
- **Phụ thuộc đã xong:** U2 (nội dung), U4 (đăng nhập, khung admin), U5 (media); không có Unit nào khác trong đồ thị của intent.
- **Điều kiện chặn từ các stage trước:** OQ-U6-6 (danh sách thành phần Markdown dùng chung, kiểm thử bộ mẫu chung) chốt ở Functional Design; OQ-U6-7 và OQ-U6-8 chốt ở NFR Design.

## Q1. [Giao hàng] Bolt U6 coi là "xong" ở mức nào để bạn duyệt checkpoint?

A. Chạy được trên Docker Compose cục bộ: soạn và lưu cả năm loại nội dung trong admin, xuất bản từng ngôn ngữ, xóa mềm và khôi phục dự án, xung đột phiên bản và khôi phục bản giữ ở trình duyệt, ảnh trong nội dung được đăng ký và chặn xóa, trang công khai hiện nội dung mới và thông báo thiếu ngôn ngữ; `pwsh -File scripts/verify.ps1` xanh. Việc deploy thật lên production làm ở giai đoạn Operation
B. Như A, cộng cả deploy lên production và soạn thử một nội dung thật ngay trong Bolt này
X. Other (please specify)

[Answer]: B

## Q2. [Giao hàng] Thứ tự các lát cắt bên trong Bolt U6 theo cách nào?

A. Rủi ro trước: (1) lõi Content cho Dự án (khóa phiên bản, slug, xuất bản theo ngôn ngữ, xóa mềm) cùng bộ dựng và kiểm tra Markdown kèm bộ mẫu chung với PublicSite; (2) đăng ký ảnh, làm mới cache, giới hạn body 1 MiB; (3) Hồ sơ, Kinh nghiệm, Kỹ năng và trang chính sách; (4) màn hình admin; (5) phần trang công khai
B. Theo từng loại nội dung, mỗi loại xuyên suốt từ API tới màn hình: Dự án (đầy đủ nhất) trước, rồi trang chính sách, Hồ sơ, Kinh nghiệm, Kỹ năng; giới hạn body và làm mới cache làm cùng lát cắt đầu
C. Backend xong hết cho cả năm loại rồi mới làm màn hình admin và trang công khai
X. Other (please specify)

[Answer]: A

## Q3. [Giao hàng] Điều bạn lo nhất về Bolt này, để làm sớm?

A. Hai bộ dựng Markdown (.NET cho xem trước và kiểm tra khi lưu, Next.js cho trang công khai) lệch nhau, làm vỡ AC2.1.3
B. Nội dung mới không hiện trên site trong ≤ 10 giây (làm mới cache mất tín hiệu hoặc thất bại, NFR2)
C. Ghi đè dữ liệu khi hai tab cùng sửa (khóa phiên bản, ảnh bìa hai đường ghi, đăng ký ảnh cùng giao dịch)
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- Q1: Bolt U6 chỉ coi là xong khi đã chạy được trên Docker Compose cục bộ (checkpoint Construction, `verify.ps1` xanh) và đã deploy lên production với một nội dung thật soạn thử và hiển thị được; phần deploy thực hiện qua các stage Operation của chính intent này.
- Q2: Thứ tự lát cắt bên trong Bolt theo rủi ro trước: (1) lõi Content cho Dự án cùng bộ dựng Markdown và bộ mẫu chung, (2) đăng ký ảnh, làm mới cache, giới hạn body, (3) Hồ sơ, Kinh nghiệm, Kỹ năng, trang chính sách, (4) màn hình admin, (5) trang công khai.
- Q3: Điều lo nhất là hai bộ dựng Markdown (.NET và Next.js) lệch nhau, nên kiểm thử bộ mẫu chung làm ngay ở lát cắt đầu.

- Looks correct
- Request changes

[Answer]: Looks correct
