# Scalability Design – u3-lockout-limits

Đầu vào: `nfr-requirements/scalability-requirements.md` (NFR9.22, NFR9.23), `entities.md` (U3).

## Thiết kế

- **Dữ liệu cố định** (NFR9.22): hai cột mới của `admin_account` có kích thước cố định; `security_events` chỉ thêm vài dòng mỗi lần khóa, seed hoặc đặt lại 2FA và không có tác vụ xóa nên bảng không tăng đáng kể. Không thêm chỉ mục ở U3; nếu sau này cần đọc theo thời gian thì thêm chỉ mục `(account_id, occurred_at)` bằng migration riêng.
- **Một bản hay nhiều bản API** (NFR9.23): khóa tài khoản ở CSDL nên đúng ở mọi bản; giới hạn theo IP nằm trong bộ nhớ từng bản nên mỗi bản đếm riêng. Production chạy một bản nên hệ quả này chỉ là ghi chú thiết kế; nếu sau này có nhiều bản thì khóa tài khoản vẫn là lớp bảo vệ chung.
- Không thêm dịch vụ, bộ nhớ đệm hay hàng đợi.

## Assumptions & Open Questions

### Assumptions

- Chỉ một bản API ở production. [assumption]

### Open questions

None.

## Sources

- `construction/u3-lockout-limits/nfr-requirements/scalability-requirements.md`
- `construction/u3-lockout-limits/functional-design/entities.md`
- `construction/u3-lockout-limits/nfr-design/nfr-design-questions.md`
