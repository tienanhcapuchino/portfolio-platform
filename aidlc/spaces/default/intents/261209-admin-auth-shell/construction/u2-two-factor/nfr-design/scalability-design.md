# Scalability Design – u2-two-factor

Đầu vào: `nfr-requirements/scalability-requirements.md`, `entities.md` (U2).

## Thiết kế

- **Giới hạn kích thước dữ liệu bằng ràng buộc** (NFR9.15): `totp_credentials(account_id)` và `pending_logins(account_id)` duy nhất; `recovery_codes` tối đa 10 hàng mỗi tài khoản do cách sinh (một bộ mỗi lần thiết lập, xóa hết khi đặt lại). Không có bảng tăng vô hạn; vé hết hạn bị dọn dần.
- **Chỉ mục** (NFR9.16): chỉ các khóa duy nhất `token_hash` và `code_hash` (cũng phục vụ tra cứu) và khóa ngoại `account_id`; không thêm chỉ mục nào khác.
- **Không trạng thái trong tiến trình**: vé, khóa, mã đều ở PostgreSQL; khóa mã hóa từ biến môi trường giống nhau ở mọi bản; các cổng một-lần là câu lệnh có điều kiện nên vẫn đúng nếu sau này chạy nhiều bản API.
- Không bộ nhớ đệm, không hàng đợi, không phân vùng.

## Assumptions & Open Questions

### Assumptions

- API vẫn chạy một bản; thiết kế không chặn mở rộng ngang nhưng không có yêu cầu làm vậy. [assumption]

### Open questions

None.

## Sources

- `construction/u2-two-factor/nfr-requirements/scalability-requirements.md`
- `construction/u2-two-factor/functional-design/entities.md`
