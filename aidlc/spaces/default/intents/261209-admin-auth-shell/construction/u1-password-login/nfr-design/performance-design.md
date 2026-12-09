# Performance Design – u1-password-login

Đầu vào: `performance-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md`.

## Ngân sách thời gian của `login`

| Bước | Mục tiêu | Ghi chú |
|---|---|---|
| Đọc và kiểm tra thân | < 5 ms | Giới hạn 4 KB, không đọc thân lớn |
| Tìm tài khoản theo email | < 10 ms | Một truy vấn theo chỉ mục duy nhất của email |
| Băm PBKDF2 (một lần, thật hoặc giả) | khoảng 100–300 ms | Thành phần lớn nhất; số vòng chọn để nằm trong ngân sách |
| Tạo phiên và đặt cookie | < 20 ms | Một lệnh INSERT |
| Dọn phiên cũ | < 20 ms, sau khi phản hồi đã sẵn sàng | Tối đa 100 hàng, lệnh riêng, lỗi không làm hỏng đăng nhập |
| Tổng p95 | ≤ 500 ms | NFR9.2 |

## Thiết kế

- **Không có bộ nhớ đệm.** Dữ liệu là một tài khoản và vài phiên; mỗi request admin tốn một truy vấn theo chỉ mục duy nhất của `tokenHash`. Bộ nhớ đệm phiên sẽ làm khó hủy phiên và không cần ở quy mô này.
- **Băm chạy trong luồng của request.** PBKDF2 là phép tính đồng bộ tốn CPU; không bọc `Task.Run` (không đem lại lợi ích vì luồng nào cũng bị chiếm). Một đăng nhập đồng thời không làm request khác chậm quá ngân sách vì VPS có nhiều lõi (xem NFR9.5 trong `scalability-design.md`).
- **Chỉ ghi khi cần (NFR9.2b).** `GET session` và các request admin khác chỉ cập nhật `lastSeenAt` khi quá 1 phút kể từ lần ghi trước (so sánh trong bộ nhớ trên hàng vừa đọc, UPDATE có điều kiện để hai request đồng thời không ghi lặp). Hầu hết request chỉ đọc.
- **Chọn số vòng bằng đo thực.** Ở Code Generation, đo một lần băm trên VPS ở 210.000 vòng; nếu vượt khoảng 300 ms thì giữ ở sàn 210.000 thay vì tăng.
- **Admin (NFR9.10).** Mã react-router và Tailwind được tách khỏi L1 theo tuyến (tải lười cho trang chủ); Vite build tĩnh; kiểm ngân sách bundle admin bằng một bước mới trong `verify.ps1` (đề xuất 250 KB gzip cho phần tải ở L1).

## Đo và kiểm

p95 trên một runner CI với ít mẫu rất nhiễu (với 50 mẫu, p95 chỉ là mẫu lớn thứ ba), nên việc kiểm chia làm các tầng có tiêu chí rõ:

| Yêu cầu | Phương pháp | Tiêu chí |
|---|---|---|
| NFR9.2 (độ trễ) | Một bước đo thủ công trên VPS ở lần smoke đầu tiên: 200 request `login` liên tiếp, ghi p95 vào `docs/` khi duyệt Unit | p95 ≤ 500 ms; chỉ là bằng chứng của Unit, không chặn CI |
| NFR9.2 (bảo vệ hồi quy) | Test tích hợp trên CI: một lần băm ở số vòng production đo bằng `Stopwatch` (trung vị của 15 lần) | Trung vị ≤ 600 ms (gấp đôi ngân sách để hấp thụ runner chậm); vượt thì test đỏ |
| NFR9.2a | Đếm số lần gọi `PasswordHasher` (bộ đếm trong test) cho nhánh email không tồn tại và nhánh mật khẩu sai | Cả hai đúng một lần; không so sánh thời gian |
| NFR9.2b | Bộ chặn lệnh của EF Core trong test đếm số câu UPDATE `lastSeenAt` cho nhiều request liên tiếp trong 1 phút | Tối đa một UPDATE |
| NFR9.5 | Test hai đăng nhập đồng thời | Cả hai hoàn tất trong 2 lần thời gian của một lần băm cộng biên độ cố định |

Dùng đồng hồ giả (`TimeProvider.Testing`) cho mọi kiểm tra liên quan thời hạn; kiểm thời gian thật chỉ ở hai dòng đo hiệu năng trên.

## Bảng theo dõi

| Yêu cầu | Giải pháp thiết kế |
|---|---|
| NFR9.2 | Ngân sách thời gian, một lần băm; kiểm theo các tầng ở "Đo và kiểm" (200 request thủ công trên VPS, trung vị 15 lần băm ≤ 600 ms trên CI) |
| NFR9.10 | Tách mã theo tuyến và bước kiểm bundle admin |

## Assumptions & Open Questions

### Assumptions

- Biên độ cố định cho test hai đăng nhập đồng thời (NFR9.5) là một hằng số của test, đề xuất 200 ms, chốt ở Code Generation. [assumption]

### Open questions

None.

## Sources

- `construction/u1-password-login/nfr-requirements/performance-requirements.md`
- `construction/u1-password-login/nfr-requirements/tech-stack-decisions.md`
- `construction/u1-password-login/functional-design/functional-spec.md`
