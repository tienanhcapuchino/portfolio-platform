# Performance Design – u3-lockout-limits

Đầu vào: `nfr-requirements/performance-requirements.md` (NFR9.18–NFR9.21), `security-design.md` (U3).

## Thiết kế

- **Một câu lệnh cho bộ đếm** (NFR9.18): câu lệnh có điều kiện ở `security-design.md` mục 2 trả kết quả bằng `RETURNING`, nên không đọc rồi ghi và không vòng lặp; thử lại chỉ khi deadlock, đúng một lần.
- **Đường ngắn cho 429 và 423** (NFR9.19): 429 do middleware trả trước mọi truy cập CSDL; 423 chỉ một lần đọc `locked_until` không theo dõi, trước khi băm mật khẩu hay đọc vé.
- **Số câu lệnh ghi theo endpoint** (NFR9.21), kiểm bằng test đếm câu lệnh:

| Endpoint, kết quả | Câu lệnh ghi |
|---|---|
| `login` đúng mật khẩu | cập nhật cổng khóa, xóa vé cũ, chèn vé |
| `2fa/verify` đúng | cập nhật tài khoản (bộ đếm 0), xóa vé, cập nhật `lastUsedStep` hoặc `usedAt`, chèn phiên |
| `setup/complete` | cập nhật tài khoản (bộ đếm 0), xóa vé, chèn credential và mã khôi phục như U2, chèn phiên |
| `setup/start`, `setup/confirm` đúng | như U2: một cập nhật có điều kiện trên `pending_logins` (không chạm tài khoản) |
| Lần sai chưa khóa | cập nhật bộ đếm |
| Lần sai làm khóa | cập nhật bộ đếm, xóa vé, chèn SecurityEvent |
| `reset-admin-2fa` | cập nhật xếp hàng, các lệnh xóa và hủy phiên của U2, chèn SecurityEvent |

- **Giới hạn trong bộ nhớ** (NFR9.20): dùng lại `AnchoredFixedWindowLimiter` qua `PartitionedRateLimiter`; xô theo (policy, endpoint, IP) nhàn rỗi quá một cửa sổ được dọn bởi bộ giới hạn; khóa xô là chuỗi nên chi phí O(1). Test dọn xô đã có trong `AnchoredFixedWindowLimiterTests`.
- Không thêm chỉ mục: `admin_account` có một hàng; `security_events` chỉ ghi thêm.

## Assumptions & Open Questions

### Assumptions

- Không có ngân sách thời gian mới theo mili-giây (xem `performance-requirements.md`). [assumption]

### Open questions

None.

## Sources

- `construction/u3-lockout-limits/nfr-requirements/performance-requirements.md`
- `construction/u3-lockout-limits/nfr-design/security-design.md`
- `construction/u3-lockout-limits/nfr-design/nfr-design-questions.md` ([Q2])
