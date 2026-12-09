# Initiative Brief – trang admin (đăng nhập và khung quản trị, U4)

## Intent và vấn đề

- Chủ site chưa có cách đăng nhập an toàn vào khu quản trị để sau này sửa nội dung, tải media và đọc tin nhắn; nội dung chỉ nạp được bằng lệnh chạy tay. (intent-statement, Q1, Q2 của intent-capture)
- Người dùng duy nhất của bản đầu là chủ site, với một tài khoản admin. (intent-statement; stakeholder-map)
- Lý do làm bây giờ: site đã chạy production và cần màn quản trị trước khi làm form liên hệ (U8), vì form cần màn Tin nhắn để đọc thư. (intent-statement, Q4)

## Xác nhận thị trường

Không áp dụng: market research không có kết quả riêng cho piece of work này, vì đây là công cụ nội bộ cho một người dùng duy nhất, không có đối thủ hay thị trường cần kiểm chứng. [assumption]

## Khả thi và rủi ro chính

- Feasibility bị bỏ qua theo kế hoạch của piece of work; ràng buộc kỹ thuật lấy từ `docs/technical-environment.md` (scope-document).
- Rủi ro đã thừa nhận ở cổng này (Q2 của approval-handoff-questions), chốt ở Inception:
  - TOTP có hiệu lực từ lúc nào nếu người dùng bỏ dở ở bước 3 của màn thiết lập (Major).
  - Chưa có trạng thái còn 0 mã khôi phục; bản đầu không có tạo bộ mã mới nên mất thiết bị TOTP khi hết mã là bị khóa.
  - Cách đếm 5 lần sai (chung hay riêng từng bước) và thời gian sống của phiên chưa chốt; quy tắc "sai 5 lần, khóa 60 phút" khác khóa tăng dần của ADR-004 (intent-statement).
  - Bản địa hóa thông báo lỗi từ API và việc nhớ ngôn ngữ đã chọn chưa chốt.
  - Nội dung đang soạn ở các Unit sau sẽ mất khi phiên hết hạn (Q7 của rough-mockups-questions); Unit soạn nội dung phải tự lưu nháp.

## Ranh giới phạm vi

Trong phạm vi bản đầu (scope-document; intent-backlog, tất cả đều Must):

- Tài khoản admin và đăng nhập bằng mật khẩu (seed bằng biến môi trường).
- TOTP 2FA và 10 mã khôi phục.
- Khóa đăng nhập sai (5 lần, 60 phút), phiên và đăng xuất.
- Khung giao diện admin có điều hướng trống.

Ngoài phạm vi: quản lý nội dung, media, form liên hệ và Turnstile, blog, thống kê.

Thứ tự làm theo phụ thuộc, bảo mật trước: tài khoản và mật khẩu, TOTP và mã khôi phục, khóa đăng nhập và phiên, khung admin.

## Concept visuals

Wireframes (`wireframes.md`) gồm 6 màn: đăng nhập bước 1 (L1), bước 2 TOTP hoặc mã khôi phục (L2), trạng thái bị khóa (L3), phiên hết hạn (L4), thiết lập TOTP lần đầu (E1), khung admin và trang đầu (H1). Quyết định giao diện chính: admin song ngữ VI/EN, sidebar đủ 8 mục nhưng mờ cho tới khi Unit tương ứng xong, đăng nhập hai bước trong một thẻ, bắt buộc tick "đã lưu mã" ở thiết lập TOTP, thông báo khóa nêu giờ mở khóa. Luồng nằm ở `user-flow.md`.

## Kế hoạch nhóm

Team formation bị bỏ qua: dự án một người, chủ dự án làm cả vai sản phẩm, kiến trúc và phát triển với AI-DLC đảm nhận các vai còn lại (stakeholder-map). Không có ngày cứng; làm trước U8. (Q3 của approval-handoff-questions)

## Khuyến nghị go/no-go

Go. Phạm vi nhỏ, đã được chủ dự án duyệt ở từng cổng (Q1 của approval-handoff-questions), các rủi ro còn mở có nơi xử lý rõ ở Requirements Analysis, User Stories và Refined Mockups.

## Assumptions & Open Questions

- Việc thêm người dùng khác sau này nằm ngoài bản đầu. [assumption]
- Quy tắc khóa "sai 5 lần, khóa 60 phút" và khóa tăng dần của ADR-004 cần chốt ở các giai đoạn thiết kế. [assumption]
- Bốn góp ý R-01 đến R-04 chưa sửa trong wireframes; chốt ở Inception (Q2 của approval-handoff-questions). [assumption]

## Sources

- `ideation/intent-capture/intent-statement.md` và `stakeholder-map.md`: intent, người dùng, người quyết định.
- `ideation/scope-definition/scope-document.md` và `intent-backlog.md`: phạm vi, thứ tự, mức ưu tiên.
- `ideation/rough-mockups/wireframes.md` và `user-flow.md`: concept visuals và luồng.
- `ideation/approval-handoff/approval-handoff-questions.md`: Q1 đến Q4.
