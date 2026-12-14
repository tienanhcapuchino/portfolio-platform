# Functional Spec – u5-media

Đầu vào: `unit-of-work.md`, `unit-of-work-story-map.md`, `stories.md` (US7.1–US7.7), `requirements.md`, `components.md`, `contract-summary.md`, `entities.md` và `rules.md` (cùng thư mục). Tài liệu này là nguồn sự thật về luồng và trạng thái; hình ER và bảng quy tắc bên dưới là bản dẫn xuất.

## Luồng 1 – Tải một ảnh (US7.1; BR1.x)

Giao diện gửi mỗi ảnh bằng một yêu cầu riêng nên các ảnh xử lý độc lập.

1. Kiểm tra quản trị (BR1.7); thiếu thì dừng.
2. Kiểm tra kích thước thân yêu cầu và file ≤ 5 MB (BR1.2).
3. Đọc nội dung file, xác định loại; không phải JPEG, PNG, WebP, GIF thì từ chối (BR1.1).
4. Kiểm tra kích thước và số điểm ảnh trong giới hạn xử lý (BR1.3).
5. Thu nhỏ cạnh dài còn tối đa 2000 điểm ảnh, xóa EXIF, chuyển WebP chất lượng ~80; GIF lấy khung đầu (BR1.4).
6. Lưu tệp WebP vào kho theo khóa mới; nếu lưu thất bại thì từ chối, không tạo bản ghi.
7. Tạo MediaAsset với publicPath dẫn xuất từ id (BR2.1); nếu ghi bản ghi thất bại thì cố xóa tệp vừa lưu; nếu cả việc xóa này lỗi hoặc tiến trình dừng giữa bước 6 và 7 thì tệp mồ côi được xử lý theo BR3.5.
8. Trả MediaAsset với usageCount bằng 0.

Trạng thái giao diện cho từng file: đang chờ → đang tải (tiến độ) → xong, hoặc lỗi (kèm lý do) → Thử lại (BR1.6, BR1.8).

## Luồng 2 – Xem và xóa ảnh (US7.2, US7.3; BR2.x, BR3.x)

1. Mở màn hình Media: lấy danh sách phân trang, mới nhất trước, với usageCount và, từ U6, danh sách nơi dùng có link tới trang sửa (BR2.2); rỗng thì hiện trạng thái trống (BR2.3).
2. Bấm Xóa: nếu usageCount bằng 0 hiện hộp xác nhận; nếu lớn hơn 0 hiện hộp chặn liệt kê nơi dùng (lấy từ endpoint usages) và không có nút xóa (BR3.2, BR3.3).
3. Xác nhận xóa: mở giao dịch, khóa dòng ảnh, kiểm tra chỗ dùng; còn dùng thì hủy giao dịch trả 409 và giao diện làm mới danh sách; không dùng thì xóa bản ghi và xóa tệp trong kho sau khi giao dịch thành công; xóa tệp lỗi thì vẫn trả thành công và xử lý theo BR3.5 (BR3.4, BR3.1).

## Luồng 3 – Đặt ảnh bìa (US7.4; BR4.x)

1. Từ ảnh chọn Đặt làm ảnh bìa dự án: lấy danh sách dự án chưa xóa mềm; rỗng thì hiện thông báo (BR4.4).
2. Chọn một dự án; nếu dự án đã có ảnh bìa hiện ghi chú thay thế (BR4.2).
3. Xác nhận: mở giao dịch, khóa dòng ảnh và dự án; dự án xóa mềm thì từ chối `project_deleted`; ảnh không còn thì `not_found` với target media (BR4.5).
4. Cập nhật Project.coverMediaId, hủy chỗ dùng của ảnh cũ và ghi chỗ dùng mới trong cùng giao dịch (BR4.1).
5. Sau khi thành công phát lệnh làm mới trang public; lỗi gọi làm mới không hủy việc lưu (BR4.3).

## Luồng 4 – Gỡ ảnh bìa (US7.5; BR5.x)

1. Từ menu ảnh chọn Gỡ khỏi ảnh bìa dự án; chọn dự án đang dùng ảnh (có thể có nhiều, kể cả dự án xóa mềm, BR5.3) và xác nhận.
2. Trong một giao dịch: đặt Project.coverMediaId rỗng, xóa MediaUsage; làm mới trang public.
3. usageCount giảm; ảnh không còn nơi dùng thì xóa được (BR5.2).

## Luồng 5 – Hiển thị ảnh bìa ở site (US7.6; BR6.x)

1. API public trả `cover { publicPath, alt }` của dự án: có khi dự án có ảnh bìa, rỗng khi chưa có.
2. Web hiện ảnh ở thẻ và đầu trang chi tiết (16:9, cắt giữa); không có ảnh thì dùng bố cục không ảnh (BR6.1, BR6.2).
3. Alt theo ngôn ngữ trang; cả hai ngôn ngữ rỗng thì dùng tên dự án (BR6.3). Ảnh lỗi tải hiện nền trung tính giữ chiều cao (BR6.4).

## Luồng 6 – Cập nhật alt (US7.7, Could; BR7.1)

Nhập altVi và altEn cho một ảnh, lưu; alt giữ sau khi tải lại và web dùng alt đúng ngôn ngữ.

## Trạng thái của một MediaAsset

| Trạng thái | Điều kiện | Chuyển sang |
|---|---|---|
| Không dùng | usageCount = 0 | Đang dùng (đặt ảnh bìa); Đã xóa (xác nhận xóa) |
| Đang dùng | usageCount ≥ 1 (kể cả dự án xóa mềm) | Không dùng (gỡ hết hoặc dự án bị xóa hẳn) |
| Đã xóa | Bản ghi và tệp đã xóa | Không quay lại; publicPath không còn phục vụ |

## Hình ER (dẫn xuất từ entities.md)

```mermaid
erDiagram
  MediaAsset ||--o{ MediaUsage : "được dùng"
  Project }o--o| MediaAsset : "ảnh bìa"
```

## Bảng quy tắc (dẫn xuất từ rules.md)

| Nhóm | Quy tắc | Stories |
|---|---|---|
| Tải và xử lý | BR1.1 đến BR1.8 | US7.1 |
| Màn hình Media | BR2.1 đến BR2.4 | US7.2 |
| Xóa | BR3.1 đến BR3.5 | US7.3 |
| Đặt ảnh bìa | BR4.1 đến BR4.5 | US7.4 |
| Gỡ ảnh bìa | BR5.1 đến BR5.3 | US7.5 |
| Hiển thị | BR6.1 đến BR6.4 | US7.6 |
| Alt | BR7.1 | US7.7 |

## Sources

- `inception/user-stories/stories.md` (US7.1 đến US7.7)
- `inception/units-generation/unit-of-work-story-map.md`
- `inception/contract-design/contract-summary.md`
- `entities.md`, `rules.md`

## Assumptions & Open Questions

None.
