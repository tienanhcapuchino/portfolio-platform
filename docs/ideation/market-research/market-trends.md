# Market Trends – Portfolio cá nhân

Đầu vào: `ideation/intent-capture/intent-statement.md` và `market-research-questions.md`. Mọi xu hướng dưới đây đều ghi nguồn; không có số liệu thị trường mới ngoài tài liệu dự án.

## Xu hướng liên quan

| Xu hướng | Ảnh hưởng tới portfolio | Nguồn |
| --- | --- | --- |
| Analytics ưu tiên quyền riêng tư, không cookie, tự host được (Umami, Plausible CE) thay cho Google Analytics | Đo được lượt xem, UTM, lượt tải CV mà không cần cookie banner, giữ Lighthouse cao | 01-guideline-ky-thuat.md, mục 8 (Q1) |
| MinIO community bị archive năm 2026, không còn bản vá; RustFS 1.0 GA 09/2026 (Apache 2.0) nổi lên làm lưu trữ S3 tự host | Media dùng RustFS là công nghệ mới, đáng viết blog nhưng rủi ro trưởng thành; giữ bản sao R2 và lối thoát qua S3 API chuẩn | 01-guideline-ky-thuat.md, mục 7 (Q1) |
| Biên Cloudflare gói Free đủ cho cá nhân: Tunnel, Zero Trust Access, WAF, Turnstile | Bảo mật mức doanh nghiệp với chi phí gần 0, đúng ràng buộc chi phí trong intent-statement | 01-guideline-ky-thuat.md, mục 3 và 11 (Q1); 02-runbook-cloudflare-vps.md |
| Phát triển có AI hỗ trợ theo quy trình có kiểm soát (AI-DLC) | Là chủ đề blog khác biệt; quá trình xây dựng tự sinh tư liệu (ghi chú sau mỗi bolt) | 03-quy-trinh-ai-dlc.md; intent-statement (Initiative Trigger) |
| Nhà tuyển dụng tiếp cận qua cả kênh trong nước và quốc tế/remote | Nội dung và SEO phải song ngữ đầy đủ | Q6; intent-statement (Q9) |

## Phân loại theo mức sẵn sàng (technology radar)

| Mức | Hạng mục |
| --- | --- |
| Adopt | Umami tự host, Cloudflare Tunnel/Access, Docker Compose, PostgreSQL |
| Trial | RustFS 1.0 (có bản sao R2 và lối thoát) |
| Hold | MinIO community, Google Analytics, dịch vụ AWS |

## Quy mô đối tượng

Đây là portfolio cá nhân, không bán sản phẩm: TAM/SAM/SOM không áp dụng. Đối tượng là recruiter/HR và tech lead/CTO ở công ty trong nước và nước ngoài/remote (intent-statement Target Customer; Q6). Thước đo thay thế là số công ty mở link UTM gửi kèm CV.

## Assumptions & Open Questions

- Mức radar Adopt/Trial/Hold là đánh giá của bước này dựa trên tài liệu dự án, chưa kiểm chứng bằng nguồn bên ngoài mới. [assumption]
