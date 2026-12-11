# Reliability Requirements – u1-contact-api

Đầu vào: `requirements.md` (NFR7, NFR10), `rules.md` (BR5.2, BR6.2, BR6.4, BR9.2), `contract-summary.md`.

| ID | Yêu cầu | Cách kiểm |
|---|---|---|
| NFR7.1 | Migration của bảng tin chỉ thêm bảng và tương thích ngược: image của SHA trước vẫn chạy đúng trên schema mới khi rollback (BR6.4) | Test chạy image cũ trên schema mới hoặc kiểm tra migration chỉ thêm |
| NFR10.1 | Không publish port mới, không thêm dịch vụ; chạy trong container API hiện có; không ảnh hưởng Odoo `odoo-school` | Kiểm tra Compose của `verify.ps1` |
| NFR10.2 | Tác vụ xóa chạy với quyền DB hiện có của API, không ghi file cục bộ, trong container chỉ đọc (BR9.3) | Test và xem xét cấu hình |
| NFR10.4 | Lỗi một lần của tác vụ xóa hoặc của Turnstile không làm API dừng. Khi lần chạy xóa lỗi, tác vụ thử lại sau 1 giờ, tối đa 6 lần trong cùng ngày, để vẫn giữ dung sai 1 ngày của NFR9; nếu cả 6 lần lỗi thì lần chạy bình thường của ngày sau xử lý (BR9.2, BR5.2) | Test lỗi giả lập với đồng hồ giả |
| NFR10.5 | Lỗi lưu trữ trả 503 `storage_unavailable` và không để lại bản ghi dở (BR6.2) | Test với cơ sở dữ liệu lỗi |
| NFR10.6 | Suy giảm có kiểm soát: nếu Cloudflare không khả dụng thì chỉ endpoint liên hệ trả 503; phần còn lại của API không bị ảnh hưởng | Test cô lập |

Mục tiêu khả dụng: không đặt SLA riêng cho Unit; theo mục tiêu chung của API. Sao lưu: dùng sao lưu cơ sở dữ liệu hiện có của dự án; không có yêu cầu thêm.

## Sources

- `requirements.md` NFR7, NFR10; `rules.md`.

## Assumptions & Open Questions

### Assumptions

- Các yêu cầu độ tin cậy NFR10.4–NFR10.6 là chi tiết hóa của NFR10 (vận hành an toàn) và FR3.3, vì requirements không có NFR riêng về độ tin cậy.

### Open questions

None.
