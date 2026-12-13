# Câu hỏi NFR Design – U6 Admin Content

Đầu vào: sáu tài liệu của `nfr-requirements/`, `functional-design/functional-spec.md`, `contract-summary.md`, `components.md`. Mã hiện có cho thấy: `HttpRevalidationNotifier` đã thử tối đa 3 lần với chờ 200 ms và 500 ms; web đã đặt `SAFE_REVALIDATE_SECONDS = 60` cho dữ liệu lấy từ API (nên lưới an toàn 5 phút của NFR2.2 đã được đáp ứng chặt hơn: 60 giây); API đã có `RateLimitingRegistration`; chưa có Content-Security-Policy ở web hay admin. Phần lớn thiết kế (bộ dựng Markdig, danh sách cho phép chung, giao dịch có khóa, ghi kép, sự kiện Seq) đã suy ra được từ các quyết định trước; chỉ còn hai điều cần bạn chọn.

## Q1. [Bảo mật] Content-Security-Policy (NFR6.11) áp dụng thế nào?

Lý do hỏi: web Next.js cần script nội tuyến cho hydration nên CSP chặt cần mã nonce theo từng yêu cầu, dễ làm vỡ trang nếu sai; admin tĩnh qua nginx thì CSP chặt dễ hơn.

A. Admin: CSP bắt buộc ngay (script chỉ từ cùng nguồn, không script nội tuyến, khung xem trước cách ly bằng sandbox); Web: CSP ở chế độ chỉ báo cáo (Report-Only) trong U6, ghi vi phạm vào log, chuyển sang bắt buộc ở lần deploy sau khi không còn vi phạm
B. Cả hai bắt buộc ngay, web dùng nonce theo từng yêu cầu: bảo vệ mạnh nhất nhưng rủi ro làm vỡ trang web và tốn công kiểm thử trong U6
C. Chưa dùng CSP trong U6; dựa vào bộ làm sạch, khung sandbox và `rel="noopener noreferrer"`; ghi CSP là việc để sau (bỏ phần CSP của NFR6.11)
X. Other (please specify)

[Answer]: B

## Q2. [Quan sát] Cảnh báo (làm mới thất bại liên tiếp, p95 lưu chậm) được báo thế nào? (NFR2.6)

Lý do hỏi: VPS dùng chung, không có hệ thống nhắn tin riêng; Seq có thể gửi cảnh báo nhưng cần cấu hình đích (email, webhook).

A. Chủ dự án xem tay trên Seq bằng hai tìm kiếm đã lưu và biểu đồ; U6 không gửi cảnh báo tự động; ghi các tìm kiếm trong runbook
B. Cấu hình cảnh báo của Seq gửi webhook hoặc email tới địa chỉ do bạn cung cấp qua biến môi trường: cần thiết lập thêm ở hạ tầng và có thể ngoài phạm vi Infrastructure Design của U6
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- Q1: CSP bắt buộc ngay ở cả admin và web; web dùng nonce theo từng yêu cầu; có vi phạm CSP thì ghi log; phải kiểm thử kỹ để không làm vỡ trang web (rủi ro đã được chấp nhận).
- Q2: Cảnh báo xem tay trên Seq bằng hai tìm kiếm đã lưu và biểu đồ, ghi trong runbook; U6 không gửi cảnh báo tự động.
- Các thiết kế còn lại suy ra từ quyết định trước: Markdig và danh sách cho phép chung; khung xem trước sandbox; giao dịch có khóa theo thứ tự Dự án rồi chỗ dùng ảnh; ghi kép trạng thái chung; hạn mức xem trước bằng bộ giới hạn tần suất sẵn có; lưới an toàn làm mới giữ SAFE_REVALIDATE_SECONDS = 60 (chặt hơn mục tiêu 5 phút); sự kiện Seq có cấu trúc.

- Looks correct
- Request changes

[Answer]: Looks correct
