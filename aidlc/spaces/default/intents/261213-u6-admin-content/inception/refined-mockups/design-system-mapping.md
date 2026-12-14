# Design System Mapping – U6 Admin Content

Đầu vào: `mockups.md`, `interaction-spec.md` (cùng thư mục), `inception/user-stories/stories.md`, `inception/requirements-analysis/requirements.md` và [Q1]–[Q6] trong `refined-mockups-questions.md`. Quyết định thư viện, token, breakpoint và vùng chạm lấy từ `docs/inception/refined-mockups/design-system-mapping.md` (shadcn/ui + Tailwind, gói token dùng chung, thành phần sao vào từng ứng dụng) và `docs/u5-media/inception/refined-mockups/design-system-mapping.md`, và không đổi.

## Ánh xạ thành phần cho U6

| Nhu cầu | Thành phần | Ứng dụng | Ghi chú |
|---|---|---|---|
| Tab ngôn ngữ, tab Soạn/Xem trước, tab Đang dùng/Thùng rác | `Tabs` | admin | Dấu "!" kèm chữ cho tab thiếu nội dung; tab thùng rác có số lượng |
| Ô nhập, vùng văn bản, nhãn | `Input`, `Textarea`, `Label`, `Form` | admin | `aria-invalid`, `aria-describedby`; lỗi bằng chữ dưới ô |
| Nút Lưu, Xuất bản, Khôi phục, Xóa hẳn | `Button` | admin | Cao tối thiểu 44 px; `destructive` cho Xóa hẳn |
| Bảng danh sách Dự án | `Table` | admin | Dưới `lg` thành thẻ |
| Menu hành động của dòng | `DropdownMenu` | admin | Nhãn "Hành động cho <tên>" |
| Hộp Kinh nghiệm, Kỹ năng, chọn ảnh, xuất bản | `Dialog` | admin | `fieldset` và `legend` cho nhóm chọn; không lồng hộp |
| Xác nhận xóa mềm, xóa hẳn; hộp xung đột | `AlertDialog` | admin | Hủy là focus mặc định (xóa); xung đột focus vào "Sao chép chữ của tôi" |
| Chọn loại Work/Education, chọn ảnh | `RadioGroup` | admin | `legend` hiển thị |
| Thông báo thành công, lỗi, banner bản giữ | `Sonner` và `Alert` | admin | Lỗi không tự ẩn; `aria-live`; `role="alert"` cho lỗi |
| Kéo thả Kinh nghiệm | dnd-kit + `Button` Lên/Xuống | admin | Thông báo `aria-live` khi đổi vị trí |
| Lưới chọn ảnh | `MediaGrid` của U5 chế độ chọn | admin | Dùng lại, không viết lại |
| Skeleton tải | `Skeleton` | admin | Cùng kích thước nội dung thật |
| Trang thông báo thiếu ngôn ngữ | thành phần P9 của chương trình | web | Dùng lại |

## Thành phần riêng của dự án (mới hoặc mở rộng)

| Thành phần | Ứng dụng | Trạng thái |
|---|---|---|
| `BilingualEditor` | admin | Mở rộng cho Dự án, trang chính sách, Hồ sơ |
| `SlugField` | admin | Mới |
| `MarkdownEditor`, `MarkdownPreview` | admin | Mới; bộ dựng và bộ làm sạch dùng chung với web để đầu ra HTML giống nhau |
| `ImagePickerDialog` | admin | Mới, dùng `MediaGrid` của U5 |
| `ConflictDialog` | admin | Mới |
| `DraftRestoreBanner` | admin | Mới |
| `ProjectTrashTabs` | admin | Mới |
| `SortableList` | admin | Mở rộng cho Kinh nghiệm |
| `ConfirmDeleteDialog` | admin | Mở rộng cho xóa mềm và xóa hẳn |

## Token dùng cho U6

Không thêm token mới: màu `muted` cho nền giữ chỗ, `destructive` cho Xóa hẳn, `warning` cho cảnh báo thiếu ngôn ngữ và banner bản giữ, `ring` cho focus, `border` cho viền trường khác nhau trong `ConflictDialog` (kèm chữ "(đã đổi)", không chỉ màu), thang khoảng cách 4 px, bo góc `radius-md`.

## Bundle

Trình soạn Markdown và dnd-kit chỉ nạp ở admin và chỉ ở các trang cần đến (tách theo route) để không làm nặng các màn hình khác; web chỉ dùng bộ dựng Markdown dùng chung, không nạp mã của trình soạn, để giữ giới hạn dung lượng bundle và Lighthouse ≥ 95 (NFR8 và NFR1 của chương trình).

## Assumptions & Open Questions

### Assumptions

None.

### Open questions

- **OQ-U6-3** Danh sách thành phần của menu "Chèn thành phần" chốt ở Functional Design; thư viện dựng Markdown cụ thể chốt ở Code Generation.

## Sources

- `mockups.md`, `interaction-spec.md` (cùng thư mục)
- `inception/user-stories/stories.md`
- `inception/requirements-analysis/requirements.md`
- `inception/refined-mockups/refined-mockups-questions.md` ([Q1]–[Q6])
- `docs/inception/refined-mockups/design-system-mapping.md`
- `docs/u5-media/inception/refined-mockups/design-system-mapping.md`
