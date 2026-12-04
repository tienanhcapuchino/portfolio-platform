# Intent Statement – Portfolio cá nhân cho Senior Backend Dev

## Problem Statement

Cần xây một portfolio cá nhân cho Senior Backend Dev, dựa trên các quyết định đã chốt trong tài liệu dự án thay vì đề xuất lại từ đầu. [desc]

CV dạng PDF/LinkedIn không thể hiện được năng lực thiết kế và vận hành hệ thống của một Senior Backend Dev; nhà tuyển dụng và tech lead cần thấy case study có số liệu, cách ra quyết định kỹ thuật và một hệ thống thật đang chạy. [Q1]

Mục tiêu của sáng kiến: [Q1]

- Một website cá nhân gồm CV, blog kỹ thuật và case study dự án. [Q1]
- Bản thân website là một case study: có API, admin, CI/CD, hạ tầng bảo mật và quan sát được. [Q1]
- Chủ site tự cập nhật nội dung qua admin, không cần sửa code hay deploy. [Q1]

## Target Customer

| Nhóm | Họ được gì | Source |
| --- | --- | --- |
| Recruiter / HR | Xem nhanh CV, tải CV PDF trong 1 click, thấy kinh nghiệm và kỹ năng | [Q1] |
| Tech lead / CTO | Đọc case study (quy mô, kiến trúc, trade-off, kết quả đo được) và blog kỹ thuật | [Q1] |
| Chủ site (Nguyễn Hữu Tiến Anh) | Sửa profile, dự án, bài viết; xem thống kê truy cập, lượt tải CV, công ty nào đã xem | [Q1] |

Nội dung phục vụ cả nhà tuyển dụng đọc tiếng Việt lẫn tiếng Anh, vì bản đầu song ngữ đầy đủ. [Q5] [Q9]

## Success Metrics

| Chỉ số | Ngưỡng | Source |
| --- | --- | --- |
| Lighthouse trên trang public (Performance, Accessibility, Best Practices, SEO) | ≥ 95 mỗi hạng mục | [Q1] |
| Độ trễ từ lúc bấm lưu ở admin tới khi nội dung hiện trên trang public, không cần deploy | ≤ 10 giây | [Q1] [Q4] |
| Nhận diện công ty đã mở portfolio qua link UTM gửi kèm CV | Biết được tên công ty cho mỗi link UTM đã được mở | [Q1] |
| Nội dung khi ra mắt | Tối thiểu 3 case study và 2 bài blog, mỗi bài có bản tiếng Việt và tiếng Anh | [Q1] [Q9] |
| Giao diện, CV và profile khi ra mắt | Có đủ bản tiếng Việt và tiếng Anh | [Q9] |
| Uptime | ≥ 99.5% | [Q1] |
| Backup | Backup hằng ngày, có kiểm tra restore | [Q1] |

## Initiative Trigger

Làm ngay bây giờ vì cả ba lý do cùng lúc: [Q2]

- Đang hoặc sắp tìm việc mới, cần portfolio để gửi kèm CV. [Q2]
- Xây thương hiệu cá nhân dài hạn. [Q2]
- Học và thử công nghệ mới (.NET 10, RustFS, AI-DLC) và viết blog về quá trình đó. [Q2]

Không có hạn ra mắt cứng: portfolio ra mắt khi đạt đủ tiêu chí thành công. [Q3]

## Initial Scope Signal

**Workflow-selected scope:** `feature` (đủ vòng đời: Ideation, Inception, Construction, Operation). [scope]

**Phạm vi sản phẩm người dùng đã xác nhận:** [Q1] [Q9] [Q10]

- Bản đầu gồm: public site (trang chủ, dự án, blog, CV, liên hệ), .NET API, admin (CRUD nội dung, media, inbox), lưu media trên RustFS, deploy lên VPS qua Cloudflare Tunnel. [Q1]
- Song ngữ Việt/Anh đầy đủ nằm trong bản đầu (giao diện, CV, toàn bộ case study và blog), thay cho việc để sau như vision.md ghi ban đầu. [Q5] [Q9]
- Portfolio thay thế site cũ đang không sử dụng trên `tienanh2709.id.vn` và dùng domain chính này ngay từ bolt đầu tiên; admin ở `portfolio-admin.tienanh2709.id.vn`. [Q1] [Q6] [Q10]
- Để sau: dashboard analytics nâng cao, OpenTelemetry + Grafana. [Q1] [Q9]
- Ngoài phạm vi: đa người dùng, đăng ký tài khoản, bình luận blog, thương mại điện tử, ứng dụng di động. [Q1]
- Ràng buộc: một người phát triển trên máy Windows với Claude Code + AI-DLC; một VPS Ubuntu 2 vCPU / 4 GB; chi phí hạ tầng gần 0 ngoài VPS và domain; không dùng dịch vụ AWS. [Q1]
- VPS dùng chung với Odoo `odoo-school`; mọi thay đổi không được làm ảnh hưởng Odoo. [Q1]

## Assumptions & Open Questions

- Uptime ≥ 99.5% được đo trên cửa sổ trượt 30 ngày bằng dịch vụ giám sát bên ngoài VPS. [assumption]
- Độ trễ ≤ 10 giây được đo từ lúc API trả về lưu thành công tới khi lần tải trang public kế tiếp (bỏ qua cache trình duyệt) hiện nội dung mới. [assumption]
