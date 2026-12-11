# Reliability Design – u1-contact-api

Đầu vào: `reliability-requirements.md`, `rules.md` (BR5.2, BR6.2, BR9.2), `nfr-design-questions.md` Q1.

## Mẫu chịu lỗi

| Tình huống | Thiết kế | Liên quan |
|---|---|---|
| Turnstile chậm hoặc lỗi | Thời gian chờ 5 giây, không thử lại ([Q1] = A), trả 503 `verification_unavailable`; đóng khi lỗi; không ảnh hưởng endpoint khác (NFR10.6). Không dùng cầu dao riêng vì trần đồng thời đã chặn số lệnh gọi treo | BR5.2, NFR10.4 |
| Lỗi lưu cơ sở dữ liệu | Trả 503 `storage_unavailable`, không để bản ghi dở (một lệnh ghi duy nhất, nguyên tử) | BR6.2, NFR10.5 |
| Tác vụ xóa lỗi | Bắt lỗi, ghi mã lỗi; thử lại sau 1 giờ, tối đa 6 lần trong ngày; lần chạy ngày sau xử lý nếu vẫn lỗi. Bộ hẹn giờ thử lại nằm trong bộ nhớ nên mất khi khởi động lại; hệ quả được chấp nhận: tin quá hạn tồn tại thêm tới lần 01:00 kế tiếp (tối đa khoảng một ngày), nằm trong dung sai một ngày của NFR9.1. Giờ chạy tính bằng `TimeProvider` (cho phép đồng hồ giả trong test) theo lịch cố định 18:00 UTC. Mỗi lô xóa tối đa 1 000 tin; khi dừng API, tác vụ có thời gian chờ hủy tối đa 10 giây | BR9.2, NFR10.4 |
| API khởi động lại | Mất bộ đếm (chấp nhận); tác vụ xóa không chạy bù lúc khởi động nhưng chạy ở lần 01:00 kế tiếp | Q3 |
| Dừng API | Tác vụ nền nhận tín hiệu hủy, hoàn tất hoặc bỏ lô đang xóa trong giao dịch (không để dở) | NFR8.3 |

## Migration và rollback (NFR7.1)

- Migration chỉ thêm bảng `contact_messages`; image của SHA trước không đọc bảng này nên vẫn chạy khi rollback; không đổi cột của bảng cũ.

## Triển khai và cô lập (NFR10.1, NFR10.2)

- Chạy trong container API hiện có, hệ thống tệp chỉ đọc; không ghi tệp cục bộ; quyền DB hiện có; không publish port; không ảnh hưởng Odoo `odoo-school`.

## Kiểm tra sức khỏe

- Không thêm kiểm tra sức khỏe riêng: `/health/ready` hiện có đã bao cơ sở dữ liệu; lỗi Turnstile không làm API mất sẵn sàng.

## Sao lưu

- Dùng sao lưu cơ sở dữ liệu hiện có của dự án; dữ liệu liên hệ nằm trong cùng cơ sở dữ liệu. Lưu ý quyền riêng tư: bản sao lưu có thể giữ tin quá 6 tháng theo vòng đời sao lưu (xem Operation).

## Sources

- `reliability-requirements.md`; `rules.md`; `nfr-design-questions.md` Q1.

## Assumptions & Open Questions

### Assumptions

- Việc bản sao lưu có thể giữ tin lâu hơn 6 tháng được nêu để chủ dự án cân nhắc ở Operation; không thuộc phạm vi Unit này.

### Open questions

None.
