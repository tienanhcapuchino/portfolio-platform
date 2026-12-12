# Kế hoạch và câu hỏi User Stories – U5 Media

Đầu vào: `inception/requirements-analysis/requirements.md` (FR7, FR7C, FR7A, NFR2, NFR6, NFR9, NFR12–NFR16). Chương trình gốc đã có bốn persona (P1 Recruiter/HR, P2 Tech lead/CTO, P3 Người nhận link CV, P4 Chủ site) và story US3.15, US3.16 cho Media ở `docs/inception/user-stories/`. U5 dùng lại các persona này và viết story mới cho phần của U5, giữ nguyên ID story gốc nơi còn đúng.

## Kế hoạch đề xuất

- **Persona**: dùng lại P4 (chủ site) cho phần quản trị; P1 và P2 cho phần xem ảnh bìa trên site.
- **Định dạng**: "As a / I want / so that", tiêu chí Given/When/Then, theo INVEST.
- **Ưu tiên**: Must cho tải, lưu, theo dõi, chặn xóa, ảnh bìa, gỡ ảnh bìa; Could cho alt hai ngôn ngữ.

## Q1. [Product] Chia story theo cách nào?

A. Theo luồng của chủ site: tải ảnh, quản lý và xóa ảnh, đặt và gỡ ảnh bìa, rồi một story cho người xem
B. Theo tính năng kỹ thuật: kiểm tra file, nén WebP, lưu trữ, theo dõi dùng, hiển thị
X. Other (please specify)

[Answer]: A

## Q2. [Product] Những tình huống biên mà review ở bước trước nêu (xóa ảnh đúng lúc đang đặt làm ảnh bìa, đặt ảnh bìa bằng ảnh vừa xóa) xử lý thế nào trong story?

A. Thêm tiêu chí: hệ thống từ chối với thông báo rõ và danh sách ảnh được làm mới
B. Ghi là giả định chấp nhận được vì chỉ có một admin, không viết tiêu chí
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- Q1: Chia story theo luồng của chủ site (tải ảnh; quản lý và xóa ảnh; đặt và gỡ ảnh bìa) cộng một story cho người xem; dùng lại bốn persona của chương trình.
- Q2: Hai tình huống biên (xóa ảnh đúng lúc đặt làm ảnh bìa; đặt ảnh bìa bằng ảnh vừa xóa) có tiêu chí từ chối với thông báo rõ và danh sách ảnh được làm mới.

- Looks correct
- Request changes

[Answer]: Looks correct
