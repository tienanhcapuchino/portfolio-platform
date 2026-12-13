# Security Requirements – u6-admin-content

Đầu vào: `functional-design/rules.md`, `requirements.md`, `contract-summary.md`, `nfr-requirements-questions.md`; `project.md` (các điều NEVER về bí mật và log).

| ID | Yêu cầu | Mục tiêu | Cách kiểm tra | Nguồn |
|---|---|---|---|---|
| NFR6.1 | Mọi endpoint ghi và xem trước nội dung dưới `/api/admin` chỉ cho quản trị viên đã đăng nhập (chính sách RequireAdmin) và qua bộ lọc yêu cầu admin hiện có (header và Origin) | Yêu cầu thiếu quyền trả 401 hoặc 403 và không có thay đổi | Test API cho từng endpoint ghi | NFR6, BR14.3 |
| NFR6.2 | Nội dung Markdown công khai luôn được làm sạch: không thẻ HTML thô, không thuộc tính sự kiện, chỉ giao thức trong danh sách cho phép, ảnh chỉ từ thư viện | Không có mẫu tấn công nào trong bộ mẫu chạy được; bộ mẫu có các mẫu script, javascript:, onerror, iframe, data: | Bộ mẫu chung chạy ở .NET và Next.js, test E2E đọc trang công khai | NFR6, BR4.3, BR4.7 |
| NFR6.3 | Không ghi mật khẩu, mã TOTP, mã khôi phục, mã phiên hay cookie vào log, audit hay Seq; sự kiện ghi nội dung không kèm văn bản nội dung | Quét log của test E2E không thấy các giá trị này | Test cấu hình Serilog và test quét log | NFR6, BR14.4, [Q4] |
| NFR6.4 | Xem trước và lưu không thực thi nội dung: bộ dựng chạy với giới hạn độ sâu lồng và kích thước đầu vào, và có thời hạn xử lý 2 giây cho xem trước và 5 giây cho lưu, hết hạn thì hủy và trả lỗi (không treo luồng) | Đầu vào xấu (lồng sâu, 100.000 ký tự một dòng) trả kết quả hoặc lỗi trong thời hạn | Test với các mẫu xấu trong bộ mẫu chung | NFR17, BR4.5 |
| NFR6.5 | Endpoint xem trước có giới hạn tần suất riêng để chặn lạm dụng | 60 yêu cầu mỗi phút mỗi phiên, vượt trả 429 | Test hạn mức | [Q1], OQ-U6-8 |
| NFR6.6 | Bản giữ ở trình duyệt chỉ chứa chữ nội dung và version, không chứa bí mật | Kiểm tra nội dung bộ nhớ trình duyệt trong test | Test giao diện | NFR19, BR11.3 |
| NFR6.7 | Khóa mã hóa TOTP, khóa ký cookie, mật khẩu admin ban đầu không đi vào mã, ảnh Docker hay cơ sở dữ liệu ở dạng rõ; U6 không thêm bí mật mới | Quét bí mật của `verify.ps1` xanh | `scripts/verify.ps1` | project.md |
| NFR6.11 | Admin hiển thị HTML xem trước do máy chủ trả về trong khung cách ly (iframe `sandbox` không có `allow-same-origin` và không cho chạy script), không chèn trực tiếp vào trang admin đang giữ phiên quản trị viên; liên kết ra ngoài có `rel="noopener noreferrer"`; site công khai và admin có Content-Security-Policy chặn script nội tuyến và nguồn ngoài không cần thiết | E2E: mẫu lọt bộ làm sạch giả định không đọc được cookie, không gọi được API admin; kiểm tra tiêu đề CSP | Test E2E và test cấu hình | R-N01 của review NFR, NFR6 |
| NFR6.8 | Lỗi trả ra ngoài dùng định dạng lỗi chuẩn của API, không lộ chi tiết nội bộ (ngăn xếp, tên bảng) | Test các mã lỗi của hợp đồng | Test API | contract-summary.md |

## Mối đe dọa chính

| Mối đe dọa | Biện pháp |
|---|---|
| Mã script chèn qua Markdown (XSS lưu trữ) | NFR6.2: làm sạch ở cả hai phía, danh sách cho phép chung, bộ mẫu chung |
| Ảnh ngoài thư viện gọi ra bên thứ ba (theo dõi) | BR4.7: chỉ tham chiếu ảnh thư viện; ảnh khác bị từ chối khi lưu |
| Xem trước dùng để làm quá tải API | NFR6.4, NFR6.5 |
| Ghi bằng phiên bị đánh cắp từ trang khác (CSRF) | NFR6.1: bộ lọc header và Origin hiện có |
| Mất dữ liệu do ghi đè bản cũ | BR9.1: khóa phiên bản cho cả năm loại |

## Sources

- `inception/requirements-analysis/requirements.md` (NFR6, NFR17, NFR19)
- `construction/u6-admin-content/functional-design/rules.md` (BR4.3, BR4.7, BR9.1, BR11.3, BR14.3, BR14.4)
- `aidlc/spaces/default/memory/project.md` (các điều NEVER về bí mật và log)
- `nfr-requirements-questions.md` ([Q1], [Q4])

## Assumptions & Open Questions

None.
