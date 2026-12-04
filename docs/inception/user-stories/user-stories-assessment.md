# User Stories – Đánh giá có cần hay không

## Decision

**Execute.**

## Rationale

Portfolio có giao diện công khai song ngữ, một giao diện admin và nhiều nhóm người dùng với mục tiêu khác nhau (recruiter/HR, tech lead/CTO, chủ site). Có logic nghiệp vụ không tầm thường: xuất bản theo lịch, nháp/đã xuất bản, soft delete, phiên và 2FA, giới hạn tần suất, vòng đời tin nhắn 6 tháng. Story với tiêu chí Given/When/Then cho QA và Code Generation một đầu vào kiểm chứng được; requirements.md đơn thuần chưa đủ mức chi tiết cho các trường hợp biên mà reviewer đã nêu. (requirements.md, review-01.md)

## Factors considered

- Loại dự án: dự án mới (greenfield), scope `feature`, 9 Unit dự kiến.
- Phạm vi hướng người dùng: có (trang public, admin).
- Tín hiệu độ phức tạp: cao về diện tích (public, admin, API, hạ tầng, vận hành), một người phát triển.
- Điều kiện của stage: có tính năng hướng người dùng và nhiều persona, nên không thuộc diện bỏ qua.

## Key areas where stories add the most value

- Luồng xuất bản không cần deploy (FR6, FR8) và các trạng thái nháp/lịch.
- Bảo vệ admin: 2FA, phiên, khôi phục (FR5).
- Liên hệ và tải CV với giới hạn tần suất, thông báo song ngữ ngay trong trang (FR3, FR4).
- Song ngữ với slug chung và chuyển ngôn ngữ (FR1).
- Thống kê UTM theo công ty (FR9).
