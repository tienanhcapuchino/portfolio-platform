# Functional Specification – u2-admin-inbox

Câu chuyện: US3.1, US3.2, US3.3, US3.4. Đầu vào: `unit-of-work.md` (U2), `unit-of-work-story-map.md`, `stories.md`, `requirements.md` (FR4), `contract-summary.md` (C2–C4), `mockups.md`, `interaction-spec.md`, `entities.md`, `rules.md`, `functional-design-questions.md` Q1–Q3.

Phạm vi bố cục: màn Tin nhắn responsive từ 360 px theo mockup đã duyệt của U8 (quyết định này thay dòng "admin chỉ máy tính" trong mục Out of scope của `requirements.md`).

## Luồng

### W1. Mở màn Tin nhắn (US3.1)

1. Kiểm tra phiên (BR1.1).
2. Đọc số trang và tin đang chọn từ URL (BR7.2, BR2.2).
3. Tải trang danh sách và số chưa đọc (BR2.1, BR7.1); hiện khung giữ chỗ trong lúc chờ.
4. Nếu rỗng: hiện hộp thư trống. Nếu lỗi: thông báo và Thử lại (BR5.2).
5. Nếu URL có tin đang chọn: chạy W2 cho tin đó.

### W2. Đọc một tin (US3.2)

1. Người dùng chọn tin; URL đổi theo tin đó.
2. Tải chi tiết. Không còn tin: W5. Lỗi khác: thông báo và Thử lại trong khung chi tiết.
3. Hiện tên, email, thời điểm nhận, nội dung dạng chữ thuần (BR6.1).
4. Nếu tin chưa đọc: đánh dấu đã đọc, cập nhật dòng danh sách và huy hiệu (BR3.1, BR3.2). Nếu đánh dấu lỗi: toast lỗi, tin vẫn là chưa đọc.
5. Bấm "Đánh dấu chưa đọc": đặt lại chưa đọc, cập nhật dòng và huy hiệu, chi tiết vẫn mở (BR3.3).

### W3. Xóa một tin (US3.3)

1. Bấm Xóa; hộp xác nhận nêu tên người gửi (BR4.1).
2. Hủy: không đổi gì.
3. Xác nhận: nút bị vô hiệu trong lúc xóa.
4. Thành công: bỏ chọn tin, tải lại trang hiện tại và số chưa đọc, lùi trang nếu rỗng (BR4.2), toast "Đã xóa".
5. Không còn tin: W5. Lỗi khác: đóng hộp, toast lỗi, tin còn nguyên (BR5.2).

### W4. Chuyển trang

1. Bấm Trước hoặc Sau; URL đổi số trang và bỏ chọn tin.
2. Tải trang mới, cuộn về đầu danh sách.

### W5. Tin không còn

1. Hiện "Tin này không còn nữa".
2. Đóng khung chi tiết, bỏ tin khỏi URL.
3. Tải lại danh sách và số chưa đọc (BR5.1).

### W6. Huy hiệu ngoài màn Tin nhắn

1. Khi khung admin được mở (sau đăng nhập hoặc tải lại), tải số chưa đọc một lần.
2. Hiển thị theo BR7.1.

## Trạng thái

### Đọc của một tin

| Từ | Sự kiện | Đến |
|---|---|---|
| (mới nhận) | u1 lưu tin | Chưa đọc |
| Chưa đọc | Mở tin | Đã đọc |
| Đã đọc | Đánh dấu chưa đọc | Chưa đọc |
| Chưa đọc hoặc Đã đọc | Xác nhận xóa, hoặc tác vụ 6 tháng của u1 | Không còn |

### Khung chi tiết

| Từ | Sự kiện | Đến |
|---|---|---|
| Chưa chọn | Chọn tin | Đang tải |
| Đang tải | Tải được | Hiện tin |
| Đang tải | Lỗi | Lỗi tải (Thử lại về Đang tải) |
| Đang tải hoặc Hiện tin | Tin không còn | Chưa chọn |
| Hiện tin | Xóa thành công, đổi trang, quay lại | Chưa chọn |

## Giao diện dữ liệu (hợp đồng C2)

| Thao tác | Kết quả | Lỗi |
|---|---|---|
| Danh sách theo trang | `MessagePage` | 401, 422, 503 |
| Số chưa đọc | `UnreadCount` | 401, 503 |
| Chi tiết | `MessageDetail` | 401, 404, 503 |
| Đánh dấu đã đọc, chưa đọc | 204 | 401, 403, 404, 503 |
| Xóa | 204 | 401, 403, 404, 503 |

Mã 403 là cách nhóm admin hiện có từ chối yêu cầu ghi thiếu bảo vệ chống CSRF; `request_too_large` (413) theo BR1.3. Số chưa đọc trả 503 `storage_unavailable` khi lỗi lưu trữ, giống các thao tác khác.

## Sơ đồ thực thể (suy ra từ `entities.md`)

```mermaid
erDiagram
    ContactMessage ||--|| MessageDetail : "đọc từ"
    ContactMessage ||--|| MessageSummary : "đọc từ"
    MessagePage ||--o{ MessageSummary : "chứa"
```

Text fallback: `MessageDetail` và `MessageSummary` được đọc từ `ContactMessage`; `MessagePage` chứa tối đa 20 `MessageSummary`.

## Tóm tắt quy tắc (suy ra từ `rules.md`)

BR1 bảo vệ endpoint; BR2 danh sách; BR3 trạng thái đọc; BR4 xóa; BR5 lỗi và trạng thái; BR6 an toàn và riêng tư; BR7 huy hiệu, URL, bố cục.

## Dữ liệu mẫu cho E2E

U2 tự tạo tin mẫu (hơn 20 tin, có tin chưa đọc và một tin chứa chuỗi giống HTML) chỉ trong môi trường test, không dựa vào U3.

## Assumptions & Open Questions

None.
