# Decision Log – phase Ideation (trang admin, U4)

Nguồn: các file câu hỏi của từng stage trong `ideation/` và `intent-statement.md`, `scope-document.md`, `intent-backlog.md`, `wireframes.md`.

| # | Stage | Quyết định | Nguồn |
| --- | --- | --- | --- |
| 1 | intent-capture | Vấn đề: chưa có cách đăng nhập an toàn vào khu quản trị | Q1 intent-capture |
| 2 | intent-capture | Người dùng duy nhất là chủ site, một tài khoản admin | Q2 intent-capture |
| 3 | intent-capture | Thành công: đăng nhập bằng mật khẩu và TOTP, vào khung admin qua Cloudflare Access, đăng xuất; sai 5 lần khóa 60 phút | Q3 intent-capture |
| 4 | intent-capture | Làm bây giờ vì cần màn Tin nhắn trước U8 | Q4 intent-capture |
| 5 | intent-capture | Chủ dự án quyết định tất cả; không báo cáo định kỳ | Q5, Q6 intent-capture |
| 6 | intent-capture | Bản đầu không làm quản lý nội dung, media, form liên hệ, blog, thống kê | Q7 intent-capture |
| 7 | scope-definition | Trong phạm vi: đăng nhập, TOTP và 10 mã khôi phục, khóa đăng nhập sai, phiên và đăng xuất, khung admin | Q1 scope-definition |
| 8 | scope-definition | Tất cả mục đều bắt buộc cho bản đầu | Q2 scope-definition |
| 9 | scope-definition | Thứ tự theo phụ thuộc, bảo mật trước; không hạn chót cứng, làm trước U8 | Q3, Q4 scope-definition |
| 10 | team-formation | Bỏ qua: dự án một người | báo cáo bỏ qua của stage |
| 11 | rough-mockups | Giữ các quy ước cũ: desktop trước, sáng/tối, Lighthouse A11y ≥ 95, vào qua Cloudflare Access | Q1 rough-mockups |
| 12 | rough-mockups | Admin song ngữ VI/EN ngay từ khung đầu | Q2 rough-mockups |
| 13 | rough-mockups | Sidebar đủ 8 mục nhưng mờ, không bấm được cho tới khi Unit tương ứng xong | Q3 rough-mockups |
| 14 | rough-mockups | Sau khi dùng mã khôi phục: báo "Còn N mã"; còn ≤ 2 mã thì giữ cảnh báo | Q4 rough-mockups |
| 15 | rough-mockups | Đăng nhập: một thẻ, hai bước, liên kết "Dùng mã khôi phục" | Q5 rough-mockups |
| 16 | rough-mockups | Thiết lập TOTP 3 bước, bắt buộc tick "đã lưu mã" | Q6 rough-mockups |
| 17 | rough-mockups | Phiên hết hạn: về đăng nhập, sau đó vào trang đầu | Q7 rough-mockups |
| 18 | rough-mockups | Thông báo khóa nêu rõ giờ mở khóa | Q8 rough-mockups |
| 19 | approval-handoff | Đồng ý intent và phạm vi, sang Inception | Q1 approval-handoff |
| 20 | approval-handoff | Thừa nhận R-01 đến R-04; chốt ở Requirements Analysis và User Stories, vẽ lại ở Refined Mockups | Q2 approval-handoff |
| 21 | approval-handoff | Nguồn lực: một người, không ngày cứng, làm trước U8 | Q3 approval-handoff |
| 22 | approval-handoff | Wireframe đủ để sang Inception | Q4 approval-handoff |

## Assumptions & Open Questions

- Việc thêm người dùng khác sau này nằm ngoài bản đầu. [assumption]
- Khóa "sai 5 lần, 60 phút" so với khóa tăng dần của ADR-004 cần chốt ở thiết kế. [assumption]
