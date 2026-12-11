# Reliability Requirements – u2-admin-inbox

Đầu vào: `requirements.md` (NFR7, NFR10), `rules.md` BR3–BR5, `contract-summary.md` C2.

| ID | Yêu cầu | Cách kiểm |
|---|---|---|
| NFR7.1 | Nếu cần thêm chỉ mục, migration tương thích ngược: chỉ cộng thêm, image của SHA trước vẫn chạy | Test migration và xem script |
| NFR10.3 | Lỗi cơ sở dữ liệu khi đọc hay ghi tin trả 503 `storage_unavailable`; màn hình giữ trạng thái trước đó và cho thử lại (BR5.2) | Test API và test thành phần |
| NFR10.4 | Khi cơ sở dữ liệu ngừng ngay ở bước xác thực phiên, API trả lỗi máy chủ của cơ chế hiện có; màn hình coi mọi mã 5xx như lỗi tạm thời và không đưa người dùng về đăng nhập | Test thành phần với 500 và 503 |
| NFR10.5 | Đánh dấu và xóa lặp lại an toàn: đánh dấu hai lần vẫn thành công, xóa lần hai trả 404 (BR3.2, BR4.2) | Test API |

Không đặt mục tiêu khả dụng riêng; inbox theo mức khả dụng của API. Sao lưu theo cơ chế database hiện có.

## Sources

- `requirements.md`; `rules.md`; mã xác thực phiên hiện có của API.

## Assumptions & Open Questions

None.
