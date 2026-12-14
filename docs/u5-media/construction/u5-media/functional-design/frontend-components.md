# Frontend Components – u5-media

Đầu vào: `mockups.md`, `interaction-spec.md`, `design-system-mapping.md`, `accessibility-checklist.md` (Refined Mockups), `stories.md`, `contract-summary.md` và `rules.md` (cùng thư mục). Admin dùng Vite, React, shadcn/ui, Tailwind; web dùng Next.js.

## Admin: màn hình Media

| Thành phần | Trách nhiệm | Props / state chính | Quy tắc |
|---|---|---|---|
| `MediaPage` | Trang chứa vùng tải và lưới; phân trang; làm mới danh sách | danh sách, trang, trạng thái tải | BR2.2, BR2.3 |
| `MediaUploader` | Vùng bấm hoặc kéo thả, nút chọn file bằng bàn phím, hàng đợi từng file | hàng đợi `{file, trạng thái, tiến độ, lỗi}` | BR1.1–BR1.3, BR1.6, BR1.8 |
| `MediaGrid` | Lưới 2/3/4 cột theo độ rộng | danh sách ảnh | BR2.2 |
| `MediaCard` | Ảnh, tên, `usageCount`, menu ba chấm; từ U6 liệt kê `usages` (tên là link tới `/projects/:id`, `/pages/:id`, `/profile`; dự án trong thùng rác chỉ có tên; quá 5 nơi thì gập lại sau nút "Xem thêm") | một ảnh | BR2.2 |
| `ConfirmDeleteDialog` | Hộp xác nhận xóa ảnh không dùng | ảnh, đang xử lý | BR3.1, BR2.4 |
| `InUseDialog` | Hộp chặn xóa, liệt kê nơi dùng, không có nút xóa | danh sách `usages` | BR3.2, BR3.3 |
| `SetCoverDialog` | Chọn dự án (`fieldset` + `legend`), ghi chú thay thế, trạng thái không có dự án | danh sách dự án, dự án chọn | BR4.1, BR4.2, BR4.4 |
| `RemoveCoverDialog` | Chọn dự án đang dùng ảnh và xác nhận gỡ | danh sách nơi dùng | BR5.1 |
| `AltForm` (Could) | Nhập altVi và altEn | hai chuỗi, tối đa 300 ký tự | BR7.1 |

## Luồng tương tác

- Mỗi file tải bằng một yêu cầu riêng, đồng thời có giới hạn song song nhỏ; tiến độ từng file; lỗi riêng kèm tên file và lý do; Thử lại cho riêng file lỗi (BR1.6, BR1.8).
- Lỗi 409 hoặc 404 khi xóa hay đặt ảnh bìa: đóng hộp, hiện thông báo rõ, làm mới danh sách (BR3.4, BR4.5); thân lỗi có `usages` hoặc `target` để chọn đúng danh sách làm mới.
- Hộp thoại: `role="dialog"` có tên, khóa focus, Esc đóng, trả focus về nút ba chấm của ảnh; thông báo tiến độ và lỗi qua vùng `aria-live` (BR2.4).
- Sao chép URL dùng `publicPath`, thông báo thành công cho trình đọc màn hình.

## Tích hợp API

Dùng client TypeScript sinh từ OpenAPI (`packages/api-client`): `GET/POST /api/admin/media`, `DELETE /api/admin/media/{id}`, `GET /api/admin/media/{id}/usages`, `PUT /api/admin/media/{id}/alt`, `GET /api/admin/projects/cover-options`, `PUT/DELETE /api/admin/projects/{id}/cover`. Mọi thao tác ghi gửi `X-Portfolio-Admin: 1`.

## Web công khai

| Thành phần | Trách nhiệm | Quy tắc |
|---|---|---|
| `ProjectCover` | Ảnh 16:9 cắt giữa, alt theo ngôn ngữ trang hoặc tên dự án, nền trung tính giữ chiều cao khi lỗi | BR6.1, BR6.3, BR6.4 |
| Thẻ dự án và trang chi tiết | Hiện `ProjectCover` khi `cover` có giá trị; không thì bố cục không ảnh, không chừa khoảng trống | BR6.2 |

## Kiểm tra form

`AltForm`: mỗi trường tối đa 300 ký tự, đếm ký tự; lỗi theo trường được gắn `aria-describedby`. Các hộp thoại khác không có trường nhập.

## Sources

- `inception/refined-mockups/` (mockups, interaction-spec, accessibility-checklist)
- `inception/contract-design/contract-summary.md`
- `rules.md`

## Assumptions & Open Questions

None.
