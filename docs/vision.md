# Vision – Portfolio cá nhân (Senior Backend Dev)

> Đầu vào ban đầu cho AI-DLC (Ideation 1.1), dùng khi dự án khởi động tháng 12/2026. Quy trình hiện tại: [workflow.vi.md](workflow.vi.md).

## Vấn đề
CV dạng PDF/LinkedIn không thể hiện được năng lực thiết kế và vận hành hệ thống của một Senior Backend Dev. Nhà tuyển dụng và tech lead cần thấy case study có số liệu, cách ra quyết định kỹ thuật, và một hệ thống thật đang chạy.

## Mục tiêu
1. Một website cá nhân gồm CV, blog kỹ thuật và case study dự án.
2. Bản thân website là một case study: có API, admin, CI/CD, hạ tầng bảo mật, quan sát được.
3. Chủ site tự cập nhật nội dung qua admin, không cần sửa code hay deploy.

## Người dùng
| Persona | Nhu cầu chính |
| --- | --- |
| Recruiter / HR | Xem nhanh CV, tải CV PDF trong 1 click, thấy kinh nghiệm và kỹ năng |
| Tech lead / CTO | Đọc case study: quy mô, kiến trúc, trade-off, kết quả đo được; đọc blog kỹ thuật |
| Chủ site (tôi) | Sửa profile, dự án, bài viết; xem thống kê truy cập, lượt tải CV, công ty nào đã xem |

## Tiêu chí thành công
- Lighthouse ≥ 95 cho Performance, Accessibility, Best Practices, SEO trên trang public.
- Nội dung sửa ở admin hiển thị trên trang public trong ≤ 10 giây (không deploy).
- Biết được công ty nào đã mở portfolio qua link UTM gửi kèm CV.
- Tối thiểu 3 case study và 2 bài blog **ở mỗi ngôn ngữ** (Việt và Anh) khi ra mắt.
- Uptime ≥ 99.5% (cửa sổ 30 ngày, đo từ ngoài VPS); backup hằng ngày có kiểm tra restore.

## Phạm vi bản đầu
Public site song ngữ Việt/Anh (trang chủ, dự án, blog, CV, liên hệ, chính sách riêng tư; EN ở `/`, VI ở `/vi`), .NET API, admin (CRUD nội dung, media, inbox, dashboard cơ bản), lưu media trên RustFS, chống bot + rate limit Cloudflare trên mọi trang public, deploy lên VPS qua Cloudflare Tunnel.

## Để sau
Dashboard analytics nâng cao, OpenTelemetry + Grafana, tìm kiếm toàn văn blog, ảnh OG tự sinh, trang Cài đặt trong admin, email báo tin nhắn mới, chuẩn WCAG đầy đủ (vẫn giữ Lighthouse Accessibility ≥ 95).

## Ngoài phạm vi
Đa người dùng, đăng ký tài khoản, bình luận blog, thương mại điện tử, ứng dụng di động.

## Ràng buộc
- Một người phát triển (máy Windows) với Claude Code + AI-DLC.
- Một VPS Ubuntu 4 vCPU / 8 GB (dùng chung với Odoo); chi phí hạ tầng gần 0 ngoài VPS và domain.
- Không dùng dịch vụ AWS.
- Dưới 5 giờ/tuần, không hạn cứng; source code giữ private.

## Thông tin đã chốt
- Họ tên / thương hiệu: Nguyễn Hữu Tiến Anh – Senior Software Developer
- Domain public: `tienanh2709.id.vn` (domain chính)
- Domain admin: `portfolio-admin.tienanh2709.id.vn`
- Email nhận liên hệ: `tienanh27092001@gmail.com`
- Các hostname còn lại (api, stats, logs, cdn, storage): chốt ở Inception 2.6/2.8, dự kiến dạng `portfolio-<tên>.tienanh2709.id.vn`.

## Lưu ý
- Apex `tienanh2709.id.vn` đang phục vụ site cũ qua Nginx host nhưng site cũ không được sử dụng: portfolio thay thế nó và dùng apex ngay từ bolt đầu (chốt ở AI-DLC Intent Capture, 02/12/2026). Route Odoo (`odoo-school.`) giữ nguyên.
