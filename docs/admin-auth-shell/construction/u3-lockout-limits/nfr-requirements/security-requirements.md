# Security Requirements – u3-lockout-limits

Đầu vào: `functional-spec.md` và `rules.md` (U3, BR20–BR25), `requirements.md` (NFR1–NFR5, NFR7, NFR8), `contract-summary.md` (423, 429, "Khi khóa", "Không lộ trạng thái"), và [Q1].

## Mô hình mối đe dọa của U3

Tài sản: tài khoản admin duy nhất, bộ đếm và trạng thái khóa, SecurityEvent. Kẻ tấn công: người đoán mật khẩu hoặc mã (bị khóa và giới hạn tần suất chặn), người cố khóa oan chủ site (chặn một phần bằng giới hạn tần suất, và chủ site mở khóa bằng `seed-admin` trên VPS), người dò trạng thái tài khoản hay email qua mã lỗi, người giả header `CF-Connecting-IP`, hai request song song nhắm vào ngưỡng hoặc vào lần khóa, và người đọc log hay bảng SecurityEvent.

## Yêu cầu

| ID | Yêu cầu | Cách kiểm |
|---|---|---|
| NFR1.21 | Bộ đếm lỗi và khóa là thao tác nguyên tử ở CSDL: N lần sai đồng thời (N ≥ 20) cho đúng một lần khóa, đúng một SecurityEvent `account_locked` và không mất lần đếm nào (BR20.2, BR23.3). | Test tích hợp song song |
| NFR1.22 | Tài khoản đang khóa không bao giờ có thêm phiên: mã đúng đến cùng lúc với lần sai thứ 5 hoặc nhận 423 và không tạo phiên mới nào, hoặc tạo phiên trước khi khóa commit (khi đó lần sai là lần thứ nhất của chuỗi mới); sau khi khóa commit, số phiên mới tạo bằng 0 (các phiên đã có được giữ, BR20.7); thứ tự khóa hàng tài khoản rồi vé, không deadlock (BR21.6, BR21.8). | Test tích hợp song song lặp nhiều lần, đếm phiên mới sau khi khóa |
| NFR1.23 | Mã trả về không lộ thêm trạng thái ngoài hợp đồng: `423` cho mọi email khi đang khóa, `401 invalid_credentials` giống nhau cho sai email và sai mật khẩu, thân lỗi chuẩn không nêu email, số lần sai hay lý do; `Retry-After` là số giây còn lại (BR20.4, BR21.2, BR21.7). | Test API về thân và header |
| NFR1.24 | Địa chỉ đếm giới hạn lấy từ `CF-Connecting-IP` chỉ khi kết nối đến từ proxy tin cậy; header giả từ nguồn khác bị bỏ qua; `ClientAddress__TrustedProxies` ở production giữ giá trị cho cloudflared (BR22.3). | Test đơn vị `ClientAddress`, test cấu hình Compose |
| NFR1.25 | Giới hạn tần suất 10 request/phút/IP/endpoint cho năm endpoint đăng nhập, xét trước mọi kiểm tra khác và trước khi băm mật khẩu, nên request bị 429 không tốn CPU băm và không đổi trạng thái khóa (BR22.1, BR22.4). | Test API tích hợp với cấu hình mặc định, gồm request vượt ngưỡng thiếu header CSRF hoặc có JSON hỏng vẫn nhận 429 (không phải 403 hay 400) |
| NFR1.26 | Đường tài khoản đang khóa trả 423 trước khi kiểm vé hay băm mật khẩu; đường email không tồn tại vẫn băm giả cùng chi phí như mật khẩu sai (BR20.4, BR21.2). | Test đơn vị thứ tự kiểm |
| NFR1.27 | SecurityEvent và log tương ứng chỉ có loại, thời điểm, id tài khoản và mã tương quan: không mật khẩu, mã, cookie, mã phiên, email hay IP; cột của bảng không có chỗ cho các giá trị đó (BR23.2). | Test log với giá trị đánh dấu; test cột; quét secret |
| NFR1.28 | Ngưỡng khóa, thời gian khóa và ngưỡng giới hạn tần suất không phải bí mật và nằm trong cấu hình có cận kiểm (1–20 lần, 1 phút–24 giờ); giá trị sai làm API không khởi động và thông báo nêu tên cấu hình (BR20.8, BR22.2). | Test khởi động |
| NFR3.3 | Không thêm nơi lưu ghi được cho container API `read_only`: khóa và SecurityEvent ở PostgreSQL, bộ đếm giới hạn trong bộ nhớ. | Kiểm tra Compose hiện có |
| NFR5.7 | E2E Playwright: khóa sau 5 lần sai cho mật khẩu, TOTP và mã khôi phục (mỗi loại một spec), màn L3 hiện giờ mở khóa HH:mm, đăng nhập đúng bị từ chối khi đang khóa; chạy trên cùng image sẽ deploy. Cô lập: cả ba spec khóa cùng một tài khoản duy nhất, nên các spec chạy tuần tự trong ba dự án Playwright nối chuỗi `dependencies`, đặt sau các spec đăng nhập khác. Spec chạy trong container `e2e` không có docker nên không gọi được `seed-admin`; overlay E2E đặt `AdminAuth__LockDuration` = `00:01:00` (cận dưới hợp lệ) và mỗi spec chờ khóa hết rồi đăng nhập đúng một lần (kiểm luôn khóa tự hết). Sửa ở Infrastructure Design. `docker-compose.e2e.yml` thêm `RateLimiting__Policies__admin-login__PermitLimit` cao theo [Q1] (NFR5.8). | Spec E2E |

## Rủi ro chấp nhận

- Một người không biết email vẫn khóa được tài khoản bằng 5 lần sai (email lạ cộng vào bộ đếm chung, BR21.2); giảm nhẹ bằng giới hạn tần suất và bằng `seed-admin` mở khóa (BR25.3). Đây là hệ quả của yêu cầu FR6.8 và `contract-summary.md`. [assumption]
- Giới hạn tần suất nằm trong bộ nhớ nên đặt lại khi API khởi động lại và tính riêng cho từng bản API; khóa tài khoản ở CSDL không bị ảnh hưởng. [assumption]

## Assumptions & Open Questions

### Assumptions

- N = 20 lần sai đồng thời là đủ để lộ lỗi đếm mà vẫn chạy nhanh trong Testcontainers. [assumption]

### Open questions

None.

## Sources

- `construction/u3-lockout-limits/functional-design/rules.md`
- `construction/u2-two-factor/nfr-requirements/security-requirements.md`
- `inception/requirements-analysis/requirements.md`
- `inception/contract-design/contract-summary.md`
