# Design System Mapping – U11 Site Branding

Đầu vào: `mockups.md`, `interaction-spec.md` (cùng thư mục), `inception/requirements-analysis/requirements.md` và [Q1]–[Q4] trong `refined-mockups-questions.md`.

## Ánh xạ thành phần cho U11

| Nhu cầu | Thành phần | Ứng dụng | Ghi chú |
|---|---|---|---|
| Khung các nhóm Logo, Favicon, Theme, Bản quyền | `Card` hoặc `fieldset` có `legend` | admin | Mỗi nhóm có tiêu đề, dấu "!" và chữ "cần sửa" khi lỗi |
| Nút Lưu, Khôi phục mặc định | `Button` | admin | Cao tối thiểu 44 px |
| Chọn kiểu logo ở header | `RadioGroup` | admin | `legend` hiển thị |
| Đặt logo riêng cho Public site, cho Admin | `Checkbox` | admin | Nhãn chữ |
| Thẻ theme | `RadioGroup` + thẻ tùy biến | admin | Xem "Thành phần riêng" |
| Ô bản quyền | `Input`, `Label`, `Form` | admin | `aria-invalid`, `aria-describedby` |
| Công tắc Sáng/Tối của xem trước | `ToggleGroup` hoặc `RadioGroup` | admin | Chỉ đổi khung xem trước |
| Hộp chọn ảnh logo/favicon | `ImagePickerDialog` và `MediaGrid` của U6/U5 | admin | Dùng lại, không viết lại |
| Hộp xác nhận khôi phục, bỏ thay đổi | `AlertDialog` | admin | Focus ban đầu vào nút an toàn |
| Hộp xung đột phiên bản | `ConflictDialog` của U6 | admin | Rút gọn còn hai nút (S5) |
| Thông báo thành công, lỗi | `Sonner` và `Alert` | admin | Lỗi không tự ẩn, `aria-live` |
| Skeleton tải | `Skeleton` | admin | Cùng kích thước nhóm thật |
| Logo ở thanh bên, trang đăng nhập | `BrandMark` (mới) | admin | Xem dưới |
| Logo ở header, dòng bản quyền ở footer | `SiteHeader`, `SiteFooter` sẵn có | web | Mở rộng, không viết lại |
| Mục "Cài đặt giao diện" | `Sidebar` item sẵn có | admin | Thêm sau Media |

## Thành phần riêng của dự án (mới hoặc mở rộng)

| Thành phần | Ứng dụng | Trạng thái |
|---|---|---|
| `SettingsForm` | admin | Mới |
| `ThemePicker` | admin | Mới |
| `ImageField` (logo, favicon) | admin | Mới, dùng `ImagePickerDialog` |
| `BrandingPreview` | admin | Mới, dùng chung token với theme |
| `BrandMark` (logo hoặc tên site) | admin, web | Mới: hiện logo, nếu không có hoặc lỗi thì hiện tên site bằng chữ |
| `SiteHeader`, `SiteFooter` | web | Mở rộng: nhận logo, kiểu hiển thị, chuỗi bản quyền |
| `Sidebar`, trang đăng nhập | admin | Mở rộng: logo và bản quyền |

## Token và theme

- Mỗi theme là một bộ giá trị cho các token màu sẵn có (`background`, `foreground`, `card`, `primary`, `secondary`, `muted`, `accent`, `success`, `danger`, `border`, `input`, `focus-ring` cùng các cặp `-foreground`), mỗi màu có cặp sáng và tối; chỉ đổi màu, không đổi khoảng cách, bo góc, phông (FR24.6).
- Theme `claude` là bộ token hiện tại; bốn theme mới (Ocean, Forest, Violet, Slate) lấy bảng màu trong `refined-mockups-questions.md` cho các token chính (nền, chữ, thẻ, nút chính, liên kết, chữ phụ); các token còn lại (secondary, muted nền, border, input, focus-ring, success, danger) được suy ra ở Code Generation theo cùng quy tắc tương phản và được kiểm tra tự động (FR24.4; NFR21). Chỉnh màu sau khi duyệt chỉ được làm ở Code Generation khi bộ kiểm tra C1 vẫn đạt và phải báo lại chủ site; màu khác với bảng đã duyệt cần chủ site chấp nhận. Theme hiện tại làm điểm so khớp: nó phải sinh ra đúng CSS như trước U11 (FR21.3).
- Public site áp theme bằng thuộc tính trên phần tử gốc trong HTML trả về; Admin áp khi khung tải. Cơ chế chi tiết (thuộc tính hay lớp, nguồn dữ liệu) chốt ở Functional Design và NFR Design.
- Chế độ sáng/tối vẫn do cơ chế sẵn có (hệ điều hành hoặc lớp `light` và `dark`) quyết định, độc lập với theme (FR1.3, FR24.1).
