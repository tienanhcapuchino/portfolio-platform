# NFR Design – u3-lockout-limits – câu hỏi

Đã chốt (không hỏi lại): thứ tự khóa hàng `admin_account` rồi `pending_logins` rồi `totp_credentials` rồi mã khôi phục, thử lại deadlock đúng một lần; giới hạn tần suất là middleware chạy trước bộ lọc endpoint với chính sách `admin-login` (10 request, 1 phút, theo endpoint, mọi nguồn) trong `RateLimiting:Policies`; cổng khóa ở đầu handler bằng một lần đọc `locked_until` không theo dõi; lần sai ghi ở giao dịch riêng với `CancellationToken.None`; `423` kèm `Retry-After` và xóa `pf_pending`; SecurityEvent bốn cột, không IP hay email; cấu hình `MaxFailedAttempts` và `LockDuration` có cận; so sánh thời gian bằng tham số `TimeProvider`. Hai điểm cách cài đặt cần bạn quyết:

## Q1. [Tổ chức mã] Bộ đếm và khóa nằm ở đâu

`AdminIdentityService` đã khoảng 480 dòng (đăng nhập, vé, TOTP, mã khôi phục, thiết lập). U3 thêm bộ đếm, giao dịch khóa, cổng khóa và thử lại deadlock.

- A. Tách một lớp riêng cùng thư mục Infrastructure (ví dụ `LoginAttemptGuard`) giữ toàn bộ logic bộ đếm, khóa và thứ tự khóa hàng; `AdminIdentityService` chỉ gọi nó: dễ đọc, dễ đạt coverage ≥ 90% và dễ test song song, nhưng thêm một lớp và một cách truyền `DbContext` và giao dịch giữa hai lớp
- B. Thêm thẳng vào `AdminIdentityService`: ít lớp hơn nhưng tệp lớn hơn nữa và khó đọc thứ tự khóa hàng khi logic rải trong nhiều phương thức
- X. Other (please specify)

[Answer]: A. Tách lớp riêng cùng thư mục Infrastructure (ví dụ `LoginAttemptGuard`).

## Q2. [Câu lệnh bộ đếm] Cách cộng bộ đếm một cách nguyên tử

- A. Một câu lệnh `UPDATE ... RETURNING` (SQL tham số hóa, chạy bằng `Database.SqlQuery`): đúng một vòng đi về, kết quả "vừa khóa" lấy ngay từ hàng trả về; thêm một chỗ dùng SQL thô cạnh hai chỗ đã có ở `AdminIdentityService` và `AdminSessionStore`
- B. `SELECT ... FOR UPDATE` hàng tài khoản rồi tính ở mã C# và ghi lại bằng EF Core: không cần SQL thô để tính, nhưng ba câu lệnh và giữ khóa hàng lâu hơn trong giao dịch
- X. Other (please specify)

[Answer]: A. Một câu lệnh `UPDATE ... RETURNING` tham số hóa.

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
