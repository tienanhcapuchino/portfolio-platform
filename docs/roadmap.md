# Roadmap

Cập nhật 01/01/2027. Gộp từ `inception/units-generation/unit-of-work.md` và `inception/delivery-planning/bolt-plan.md` (bản đầy đủ vẫn ở đó). Thứ tự làm là thứ tự trong bảng; mỗi Unit chưa làm sẽ thành một việc cỡ M hoặc L trong [work/](work/).

## Đã xong

| Unit                     | Nội dung                                             | Deploy          | Tài liệu                                                                                                                         |
| ------------------------ | ---------------------------------------------------- | --------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| U1 `u1-skeleton`         | Monorepo, Compose, web tĩnh, `api/health`, CI        | 08/12           | [construction/u1-skeleton/](construction/u1-skeleton/)                                                                           |
| U2 `u2-content-api`      | EF Core, PostgreSQL, endpoint public, seed           | 08/12           | [construction/u2-content-api/](construction/u2-content-api/)                                                                     |
| U3 `u3-public-site`      | Public site đọc dữ liệu, revalidate, CV PDF          | 08/12           | [construction/u3-public-site/](construction/u3-public-site/), [public-site-redesign/](public-site-redesign/)                     |
| U4 `u4-auth-admin-shell` | Đăng nhập, 2FA, khóa tăng dần, khung admin           | 10–11/12        | [admin-auth-shell/](admin-auth-shell/)                                                                                           |
| U8 `u8-contact`          | Form liên hệ, Turnstile, inbox                       | 11/12           | [contact-form/](contact-form/)                                                                                                   |
| U5 `u5-media`            | Ảnh tải lên qua RustFS, chặn xóa ảnh đang dùng       | 13/12           | [u5-media/](u5-media/)                                                                                                           |
| U6 `u6-admin-content`    | Admin sửa profile, kinh nghiệm, dự án, kỹ năng       | 14/12, vá 15/12 | [u6-admin-content/](u6-admin-content/)                                                                                           |
| U11 `u11-site-branding`  | Logo, favicon, 5 theme, tên site, bản quyền song ngữ | 19/12           | [u11-site-branding/](u11-site-branding/)                                                                                         |
| Hotfix review 1 và 2     | Sửa theo review portfolio                            | 19/12, 20/12    | [hotfix-portfolio-review/](hotfix-portfolio-review/README.md), [hotfix-portfolio-review-2/](hotfix-portfolio-review-2/README.md) |

## Tiếp theo

| Thứ tự | Unit                       | Nội dung                                                                                                                                                       | Phụ thuộc   | Cỡ  | Trạng thái                                                                                                                                                                                                |
| ------ | -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- | --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1      | U12 `u12-cv-template`      | Admin chọn và cấu hình mẫu CV PDF, xem trước theo ngôn ngữ                                                                                                     | U6, U11     | M   | Chưa                                                                                                                                                                                                      |
| 2      | U14 `u14-home-bot-verify`  | Turnstile khi vào trang chủ, cho phép crawler hợp lệ                                                                                                           | U3, U8      | M   | Chưa                                                                                                                                                                                                      |
| 3      | U7 `u7-blog`               | Blog song ngữ: editor, lịch xuất bản, RSS, sitemap                                                                                                             | U3, U6      | L   | Chưa                                                                                                                                                                                                      |
| 4      | U10 `u10-launch-readiness` | Màn hình kiểm tra ra mắt và xác nhận                                                                                                                           | U6, U7      | M   | Chưa                                                                                                                                                                                                      |
| 5      | U9 `u9-analytics`          | Ghi lượt tải CV, dashboard Umami và UTM                                                                                                                        | U3, U4      | M   | Chưa                                                                                                                                                                                                      |
| 6      | U13 `u13-change-password`  | Admin tự đổi mật khẩu (ưu tiên thấp)                                                                                                                           | U4          | M   | Chưa                                                                                                                                                                                                      |
| 7      | U15 `u15-public-site-v2`   | Thiết kế lại public site theo "tường dụng cụ": 5 theme mới, font, trang chủ, dự án, mô phỏng luồng (editor admin), CV in, command palette, sửa lỗi theme admin | U3, U6, U11 | L   | Đã deploy 25/12, các đợt sửa 26/12, 27/12, 28/12, 29/12/2026 và 01/01/2027 ([runbook](runbooks/deploy-public-site-v2.md)); parity đã thay bằng so ảnh chụp chính site ([ADR-0046](adr/0046-visual-snapshots.md)); lô 19 (CV, dòng availability) và lô 20 (năm theo giờ VN, đường lui ảnh chân dung, gói phụ thuộc, [kế hoạch](work/270101-lot20.md)) đã deploy 01/01/2027; Lighthouse ở job riêng đạt trung vị 99–100 cả 7 trang trong lần deploy đó nhưng chưa chặn publish ([ADR-0047](adr/0047-lighthouse-measurement.md)); còn bật chặn lại và cổng kích thước CSS/JS |

## Việc mở ngoài Unit

- Backup và giám sát backup (ADR-0010, ADR-0011, đã chấp nhận nhưng chưa làm): backup cơ sở dữ liệu hằng đêm giữ 7 ngày, heartbeat ngoài VPS báo khi backup lỗi. Nên làm trước U7 (blog) vì nội dung sẽ nhiều hơn. Cỡ M.
- U5: đo RAM RustFS khi có tải, thử ảnh 40 megapixel, sao lưu volume ảnh lên R2.
- Danh sách task ngày 16/12: trường dự án, đường dẫn trang trạng thái (`STATUS_PAGE_URL`) và email liên hệ đã làm trong hotfix 19/12 (xem CHANGELOG); cần xác nhận lại tiêu đề Context và nhãn loại experience.
- Operation: giám sát, xử lý sự cố, đo hiệu năng, phản hồi; làm thành việc riêng khi cần.

## Điểm tích hợp cần nhớ

- Mọi endpoint quản trị dùng chính sách `RequireAdmin` của U4.
- Content (U6, U7) đăng ký ảnh đang dùng với Media (U5) khi lưu.
- Sự kiện "đã tải CV" do U3 phát; U9 thêm bên nhận.
