# Requirements Analysis – Câu hỏi làm rõ

Đầu vào: `ideation/intent-capture/intent-statement.md`, `ideation/scope-definition/scope-document.md`, `ideation/rough-mockups/wireframes.md`, `ideation/approval-handoff/initiative-brief.md` (các câu hỏi mở chuyển sang Inception), `inception/practices-discovery/team-practices.md`. Những gì đã chốt ở các bước trước không hỏi lại; dưới đây chỉ là các điểm còn mở và các trường hợp biên cần một quyết định của bạn.

## Q1. [Chủ sản phẩm] "Ra mắt" nghĩa là gì

Practices Discovery chốt: apex `tienanh2709.id.vn` chỉ chuyển sang portfolio ở lần deploy thật đầu tiên (Operation). Cần một định nghĩa kiểm thử được cho mốc "ra mắt" gắn với tiêu chí 3 case study + 2 blog mỗi ngôn ngữ.

A. Ra mắt = lần deploy thật đầu tiên lên apex; chỉ deploy khi đã đủ 3 case study + 2 blog mỗi ngôn ngữ; trước đó site không công khai ở đâu cả
B. Deploy thật lên apex sớm (khi nền tảng xong) nhưng chặn công cụ tìm kiếm (`noindex`) và không gửi link; "ra mắt" = bỏ `noindex` + gửi link kèm CV khi đủ nội dung
C. Not yet defined
X. Other (please specify)

[Answer]: A. Ra mắt = lần deploy thật đầu tiên lên apex; chỉ deploy khi đã đủ 3 case study + 2 blog mỗi ngôn ngữ; trước đó site không công khai ở đâu cả

## Q2. [Vận hành] Chỉ số backup đo được

Tiêu chí "backup hằng ngày có kiểm tra restore" cần ngưỡng pass/fail.

A. Mỗi ngày trước 04:00 (giờ VN) có bản dump DB portfolio + đồng bộ media lên R2; mất dữ liệu tối đa 24 giờ (RPO); khôi phục toàn bộ trong ≤ 2 giờ (RTO); `backup-check.yml` hằng tuần restore bản mới nhất và so số dòng các bảng chính, lệch là lỗi
B. Như A nhưng RTO ≤ 8 giờ
C. Not yet defined
X. Other (please specify)

[Answer]: B. Như A nhưng RTO ≤ 8 giờ

## Q3. [Chủ sản phẩm] Quy ước link UTM theo công ty

Dashboard nhóm lượt xem theo công ty dựa trên tham số UTM. Người xem chặn analytics sẽ không được đếm.

A. `utm_source=cv`, `utm_campaign=<slug-cong-ty>` (chữ thường, gạch nối, ví dụ `fpt-software`); dashboard nhóm theo `utm_campaign`; chấp nhận không đếm được người chặn tracking
B. Như A nhưng thêm `utm_content=<vi|en>` để biết bạn gửi bản ngôn ngữ nào
C. Not yet defined
X. Other (please specify)

[Answer]: A. `utm_source=cv`, `utm_campaign=<slug-cong-ty>` (chữ thường, gạch nối, ví dụ `fpt-software`); dashboard nhóm theo `utm_campaign`; chấp nhận không đếm được người chặn tracking

## Q4. [Thiết kế] Trang khi người xem bị chặn hoặc vượt giới hạn

Mọi trang public có xác minh bot và rate limit của Cloudflare. Cần chốt người xem thật bị chặn nhầm thấy gì.

A. Trang mặc định của Cloudflare (thử thách/429) cho chặn ở biên; riêng tải CV và form liên hệ (giới hạn ở API) hiện thông báo song ngữ trong trang như wireframe
B. Trang lỗi 429 song ngữ tự thiết kế cho mọi trường hợp, có email liên hệ dự phòng
C. Not yet defined
X. Other (please specify)

[Answer]: A. Trang mặc định của Cloudflare (thử thách/429) cho chặn ở biên; riêng tải CV và form liên hệ (giới hạn ở API) hiện thông báo song ngữ trong trang như wireframe

## Q5. [Chủ sản phẩm] Slug khi chuyển ngôn ngữ

Nút `[EN|VI]` phải giữ nguyên trang đang xem khi chuyển ngôn ngữ.

A. Một slug dùng chung cho cả hai ngôn ngữ (thường tiếng Anh không dấu): `/projects/x` ↔ `/vi/projects/x`
B. Slug riêng cho từng ngôn ngữ (`/projects/order-service` ↔ `/vi/projects/he-thong-don-hang`), hệ thống tự ánh xạ khi chuyển
C. Not yet defined
X. Other (please specify)

[Answer]: A. Một slug dùng chung cho cả hai ngôn ngữ (thường tiếng Anh không dấu): `/projects/x` ↔ `/vi/projects/x`

## Q6. [Bảo mật] Thiết lập và khôi phục 2FA, phiên đăng nhập

Bạn là người dùng admin duy nhất; bị khóa ngoài admin là rủi ro thật.

A. Tài khoản admin tạo bằng lệnh seed một lần (mật khẩu qua biến môi trường); lần đăng nhập đầu bắt buộc thiết lập 2FA và nhận 10 mã khôi phục dùng một lần; phiên hết hạn sau 8 giờ không hoạt động, tối đa 7 ngày; khi đang sửa mà hết phiên thì nội dung chưa lưu được giữ lại để lưu sau khi đăng nhập lại
B. Như A nhưng phiên hết hạn sau 30 phút không hoạt động
C. Not yet defined
X. Other (please specify)

[Answer]: A. Tài khoản admin tạo bằng lệnh seed một lần (mật khẩu qua biến môi trường); lần đăng nhập đầu bắt buộc thiết lập 2FA và nhận 10 mã khôi phục dùng một lần; phiên hết hạn sau 8 giờ không hoạt động, tối đa 7 ngày; khi đang sửa mà hết phiên thì nội dung chưa lưu được giữ lại để lưu sau khi đăng nhập lại

## Q7. [Tuân thủ] Thời gian lưu dữ liệu cá nhân

Trang chính sách riêng tư phải nêu thời gian lưu tin nhắn liên hệ (tên, email, nội dung, hash IP).

A. Tin nhắn liên hệ tự xóa sau 12 tháng; xóa ngay khi người gửi yêu cầu qua email
B. Tự xóa sau 6 tháng
C. Giữ đến khi bạn tự xóa trong admin
D. Not yet defined
X. Other (please specify)

[Answer]: B. Tự xóa sau 6 tháng

## Q8. [Kỹ thuật] Giới hạn file media upload

A. Chỉ ảnh JPEG, PNG, WebP, GIF; tối đa 5 MB mỗi file; tự nén và chuyển WebP khi upload; không cho SVG (rủi ro script)
B. Như A, thêm PDF (tối đa 10 MB) để đính kèm tài liệu trong case study
C. Not yet defined
X. Other (please specify)

[Answer]: A. Chỉ ảnh JPEG, PNG, WebP, GIF; tối đa 5 MB mỗi file; tự nén và chuyển WebP khi upload; không cho SVG (rủi ro script)

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
