# Functional Design – u3-lockout-limits – câu hỏi

Đã chốt (không hỏi lại): 5 lần sai liên tiếp thì khóa cố định 60 phút, một bộ đếm chung cho mật khẩu sai, mã TOTP sai, mã khôi phục sai và mã sai ở bước xác nhận thiết lập 2FA (FR6.1, FR6.2, FR6.8); đang khóa thì mọi lần thử bị `account_locked` 423 kèm `Retry-After` và không đổi giờ mở khóa (FR6.3, FR6.6); đăng nhập đúng qua cả hai bước hoặc hết 60 phút thì bộ đếm về 0 (FR6.1, FR6.7); email không tồn tại trả `invalid_credentials` và không tạo bộ đếm (FR6.8); 10 request/phút/IP cho mỗi endpoint đăng nhập, vượt thì 429 `rate_limited` kèm `Retry-After`, xét trước khi tính lần sai, ngưỡng trong config, IP lấy từ `CF-Connecting-IP` của proxy tin cậy (FR11.1); SecurityEvent có loại, thời điểm và id tài khoản, không có bí mật, ghi cả vào CSDL lẫn log có cấu trúc (FR6.4, SecurityAudit); lệnh seed và đặt lại 2FA cũng ghi SecurityEvent (AC7.2.3). Cách đếm nguyên tử, cột bộ đếm và tên chính sách giới hạn tôi tự quyết ở thiết kế. Bốn điểm cần bạn quyết:

## Q1. [Lần sai thứ 5] Phản hồi của chính lần sai thứ 5

Yêu cầu nói "lần thứ 5 sai thì tài khoản bị khóa" nhưng chưa nói lần đó trả gì.

- A. Trả ngay `account_locked` 423 kèm `Retry-After` (và màn L3 hiện giờ mở khóa): chủ site biết ngay mình bị khóa, nhưng lần đó không còn cho biết mật khẩu hay mã sai
- B. Trả `invalid_credentials` hoặc `invalid_code` 401 như các lần trước; từ lần thử kế tiếp mới trả 423: phản hồi đồng nhất, nhưng chủ site chỉ biết bị khóa sau khi thử thêm lần nữa
- X. Other (please specify)

[Answer]: A. Trả ngay `account_locked` 423 kèm `Retry-After`; lần sai thứ 5 không còn cho biết mật khẩu hay mã sai.

## Q2. [Khi khóa] Phiên và vé đang có lúc tài khoản bị khóa

Khóa chỉ chặn đăng nhập; yêu cầu không nói gì về những gì đã có.

- A. Hủy các vé chờ (`PendingLogin`) của tài khoản, giữ nguyên các phiên đang đăng nhập: khóa chặn việc đoán mật khẩu và mã mà không đá chủ site khỏi phiên hợp lệ của họ
- B. Hủy cả vé chờ lẫn mọi phiên đang đăng nhập: chặt hơn, nhưng một kẻ đoán sai 5 lần có thể đá chủ site ra khỏi phiên đang dùng (tự gây từ chối dịch vụ)
- X. Other (please specify)

[Answer]: A. Hủy các vé chờ của tài khoản, giữ nguyên các phiên đang đăng nhập.

## Q3. [Lỗi cũ] Lần sai có "hết hạn" khi không bị khóa không

FR6.1 nói "5 lần sai liên tiếp" và chỉ đặt lại bộ đếm khi đăng nhập đúng hoặc sau 60 phút khóa; chưa nói lần sai rải rác nhiều ngày.

- A. Đúng chữ yêu cầu: bộ đếm chỉ về 0 khi đăng nhập đúng hoặc sau khi hết khóa; 4 lần sai cách nhau nhiều ngày rồi 1 lần sai nữa vẫn khóa 60 phút
- B. Thêm quy tắc mới: nếu lần sai gần nhất đã quá 60 phút thì bộ đếm về 0 trước khi tính lần sai mới; tránh khóa oan chủ site gõ nhầm rải rác, nhưng thêm một quy tắc ngoài yêu cầu đã duyệt và kẻ tấn công thử 4 lần mỗi giờ không bao giờ bị khóa
- X. Other (please specify)

[Answer]: A. Đúng chữ yêu cầu: bộ đếm chỉ về 0 khi đăng nhập đúng hoặc sau khi hết khóa.

## Q4. [SecurityEvent] Thời gian giữ SecurityEvent

Mỗi lần khóa, seed và đặt lại 2FA ghi một dòng; số dòng rất ít (một người dùng).

- A. Giữ mãi, không có lệnh hay tác vụ xóa ở U3: đơn giản, bảng không thể phình đáng kể và không mất dấu vết điều tra
- B. Tự xóa các dòng quá 365 ngày: thêm một tác vụ dọn nền và một quy tắc, đổi lại bảng gọn
- X. Other (please specify)

[Answer]: A. Giữ mãi, không có tác vụ xóa ở U3.

## Consolidated Summary Confirmation

- Looks correct
- Request changes


[Answer]: Looks correct
