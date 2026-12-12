# Design System Mapping – U5 Media

Đầu vào: `mockups.md`, `interaction-spec.md` (cùng thư mục), `inception/user-stories/stories.md`, `inception/requirements-analysis/requirements.md`, `ideation/rough-mockups/wireframes.md` và [Q1]–[Q2] trong `refined-mockups-questions.md`. Quyết định thư viện, token, breakpoint và vùng chạm lấy từ `docs/inception/refined-mockups/design-system-mapping.md` (shadcn/ui + Tailwind, gói token dùng chung, thành phần sao vào từng ứng dụng) và không đổi.

## Ánh xạ thành phần cho U5

| Nhu cầu | Thành phần | Ứng dụng | Ghi chú |
|---|---|---|---|
| Nút Tải lên, Đặt ảnh bìa, Gỡ, Xóa | `Button` | admin | Biến thể `destructive` cho Xóa; cao tối thiểu 44 px |
| Menu hành động của ô ảnh | `DropdownMenu` | admin | Nút ba chấm có nhãn "Hành động cho <tên ảnh>" |
| Tiến độ tải từng file | `Progress` | admin | `aria-valuenow`, nhãn tên file |
| Hộp đặt ảnh bìa | `Dialog` | admin | `fieldset` và `legend` cho nhóm chọn dự án (`RadioGroup`) |
| Xác nhận xóa, xác nhận gỡ | `AlertDialog` | admin | Focus mặc định nút Hủy |
| Thông báo thành công, lỗi | `Sonner` (toast) và `Alert` | admin | Lỗi không tự ẩn; vùng `aria-live` |
| Lưới tải | `Skeleton` | admin, web | Cùng kích thước nội dung thật |
| Ảnh bìa trong thẻ dự án | `Card` + `ProjectCover` | web | Tỷ lệ 16:9, `object-fit: cover`; khung giữ chỗ khi lỗi |
| Phân trang lưới | `Button` (Trước, Sau) | admin | Hiển thị "Trang n/m" |

## Thành phần riêng của dự án (mới hoặc mở rộng)

| Thành phần | Ứng dụng | Trạng thái |
|---|---|---|
| `MediaUploader` | admin | Đã có đặc tả, mở rộng cho tải nhiều file và lỗi từng file |
| `MediaGrid`, `MediaCard` | admin | Mới |
| `SetCoverDialog`, `RemoveCoverDialog` | admin | Mới |
| `ProjectCover` | web | Mới |

## Token dùng cho U5

Không thêm token mới: màu `muted` cho nền giữ chỗ, `destructive` cho Xóa, `ring` cho focus, `radius-md` cho ô ảnh, thang khoảng cách 4 px. Thêm một lớp tiện ích `aspect-video` (16:9) và `aspect-square` (1:1) của Tailwind, không cần token riêng. Ảnh bìa dùng nền `muted` làm khung giữ chỗ phải đạt tương phản ≥ 3:1 với viền (hoặc có viền) theo yêu cầu chung.

## Bundle

Thành phần `DropdownMenu`, `Dialog`, `RadioGroup`, `Progress` chỉ sao vào admin; `ProjectCover` ở web là thành phần nhẹ không thêm thư viện, để giữ giới hạn dung lượng bundle và Lighthouse ≥ 95 (NFR1 của chương trình).

## Assumptions & Open Questions

None.
