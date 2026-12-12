# Interaction Spec – U5 Media

Đầu vào: `mockups.md` (cùng thư mục), `ideation/rough-mockups/user-flow.md`, `inception/user-stories/stories.md`, `inception/requirements-analysis/requirements.md` và [Q1]–[Q2] trong `refined-mockups-questions.md`. Mô tả thành phần theo `component-spec-template.md`. `MediaUploader` và `ConfirmDeleteDialog` đã có đặc tả ở chương trình (`docs/inception/refined-mockups/interaction-spec.md`); dưới đây mở rộng cho U5.

## MediaUploader (mở rộng)

| Field | Value |
|---|---|
| Component | MediaUploader |
| Description | Vùng tải một hoặc nhiều ảnh, báo tiến độ và lỗi theo từng file |
| Category | input |

| State | Mô tả | Trigger |
|---|---|---|
| default | Vùng thả và nút "Chọn ảnh" | tải màn hình |
| dragover | Viền nổi bật kèm chữ "Thả để tải lên" | kéo file qua vùng |
| uploading | Mỗi file một hàng có tên, `Progress`, nút Hủy | bắt đầu tải |
| partial-error | File hợp lệ vẫn hoàn tất, file lỗi hiện lý do riêng và nút Bỏ qua | một vài file lỗi (US7.1) |
| error | Lỗi mạng hoặc máy chủ, giữ lưới, có Thử lại | lỗi tải |
| processing | Tải đạt 100%, hàng file ghi "Đang xử lý ảnh…" đến khi máy chủ lưu xong | chờ máy chủ |
| too-large-to-process | Lỗi "Ảnh quá lớn để xử lý; chọn ảnh nhỏ hơn" cho riêng file đó | vượt giới hạn xử lý (AC7.1.5) |

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| accept | string[] | no | JPEG, PNG, WebP, GIF | Loại cho phép (kiểm tra thêm ở API) |
| maxBytes | number | no | 5 MB | Giới hạn mỗi file |
| onUploaded | function | yes | — | Gọi khi một ảnh lưu xong, làm mới lưới |

- Kiểm tra sơ bộ ở trình duyệt (loại, kích thước) chỉ để báo sớm; API luôn kiểm tra lại (FR7.1, FR7.6).
- **Truy cập:** vùng thả có nút thật "Chọn ảnh" (bàn phím); mỗi `Progress` có `aria-valuenow` và nhãn tên file; kết quả từng file được thông báo trong vùng `aria-live="polite"`, lỗi không tự ẩn (NFR16).

## MediaGrid và MediaCard

| Field | Value |
|---|---|
| Component | MediaGrid, MediaCard |
| Description | Lưới ảnh có phân trang; mỗi ô là một ảnh với nhãn số nơi dùng và menu hành động |
| Category | display |

| State | Mô tả | Trigger |
|---|---|---|
| loading | Skeleton cùng kích thước ô | tải danh sách |
| empty | "Chưa có ảnh nào" kèm nút Tải lên | không có ảnh |
| default | Ô ảnh thu nhỏ 1:1 cắt giữa, nhãn "Dùng: n" hoặc "Chưa dùng" | có ảnh |
| error | Thông báo và nút Thử lại | lỗi tải danh sách |

- Menu hành động là `DropdownMenu`: Sao chép URL, Đặt làm ảnh bìa dự án, Xóa (Sửa mô tả khi US7.7 làm). Mũi tên và Enter dùng được; Esc đóng và trả focus về nút ba chấm.
- Sao chép URL: dùng Clipboard API; thành công báo "Đã sao chép" qua `aria-live`; nếu trình duyệt chặn thì hiện URL trong ô chọn sẵn để sao chép tay.
- Đổi trang giữ vị trí cuộn về đầu lưới và thông báo "Trang 2/3".

## SetCoverDialog (mới)

| Field | Value |
|---|---|
| Component | SetCoverDialog |
| Description | Chọn dự án để đặt ảnh đã chọn làm ảnh bìa |
| Category | feedback |

| State | Mô tả | Trigger |
|---|---|---|
| default | Danh sách dự án (chưa xóa mềm) chọn một; "Đặt ảnh bìa" tắt đến khi chọn | mở hộp |
| no-projects | "Chưa có dự án để gắn ảnh bìa", chỉ có Đóng | không có dự án |
| submitting | Nút đang xử lý, hộp không đóng | bấm Đặt ảnh bìa |
| error | Giữ hộp, thông báo lỗi và Thử lại | lỗi lưu |
| projects-loading | Skeleton danh sách dự án | mở hộp |
| projects-error | Thông báo lỗi và nút Thử lại | lỗi tải dự án |
| conflict | Ảnh vừa bị xóa ở nơi khác: từ chối, đóng hộp, làm mới lưới, focus về nút ba chấm (hoặc đầu lưới nếu ô đã biến mất) | AC7.4.5 |
| success | Đóng hộp, báo thành công, số "Dùng" tăng | lưu xong |

- **Truy cập:** `role="dialog"` có tên "Đặt làm ảnh bìa dự án"; focus bị khóa trong hộp; focus ban đầu vào nhóm chọn dự án; Esc đóng; khi đóng focus trả về nút ba chấm đã mở; nhóm chọn dùng `fieldset` và `legend` (AC7.4.7).
- Ghi chú ở dự án đã có ảnh bìa bằng chữ, không chỉ màu; hộp không có lối gỡ ảnh bìa.
- Khi lưu xong, ảnh bìa cũ của dự án (nếu có) trở về "Chưa dùng" nếu không còn nơi nào dùng (AC7.4.2).
- **Tên ảnh** dùng trong nhãn và tiêu đề là tên file đã làm sạch kèm ngày giờ tải lên ngắn, để phân biệt các ảnh trùng tên.

## ConfirmDeleteDialog (dùng cho xóa ảnh) và RemoveCoverDialog

- **Xóa ảnh chưa dùng:** `AlertDialog`, focus mặc định Hủy, Xóa là destructive, Esc đóng, focus trả về nút ba chấm (AC7.3.1, AC7.3.6).
- **Ảnh đang dùng:** hộp chặn chỉ có Đóng, liệt kê dự án (ghi "(đã xóa mềm)" nếu có) và chỉ dẫn dùng "Gỡ khỏi ảnh bìa dự án" trong menu của ảnh (AC7.3.2, AC7.3.3). Hộp này không có nút gỡ.
- **RemoveCoverDialog:** mở từ mục "Gỡ khỏi ảnh bìa dự án" trong menu hành động của ảnh (mục chỉ hiện khi ảnh đang là ảnh bìa); `AlertDialog` liệt kê các dự án đang dùng ảnh làm ảnh bìa (chọn một hoặc nhiều), Hủy mặc định, nút "Gỡ ảnh bìa" tắt đến khi chọn; thành công báo "Đã gỡ ảnh bìa, trang public cập nhật trong vài giây" (AC7.5.1 đến AC7.5.4).
- Mọi hộp thoại mở từ menu của ảnh; đóng hộp thì focus trả về nút ba chấm của ảnh đó. Không có hộp lồng hộp.
- **Trạng thái xóa:** deleting (nút đang xử lý), delete-error (giữ hộp, Thử lại), delete-success (đóng hộp, ảnh biến khỏi lưới, báo "Đã xóa ảnh").

## Tình huống đồng thời

- Xóa ảnh vừa được đặt làm ảnh bìa ở nơi khác, hoặc đặt ảnh bìa bằng ảnh vừa bị xóa: API từ chối, giao diện báo rõ và làm mới lưới (AC7.3.4, AC7.4.5).

## Cập nhật trang public

- Sau khi đặt hoặc gỡ ảnh bìa thành công, trang public hiển thị thay đổi trong ≤ 10 giây (NFR2); admin hiển thị cùng thông báo.

## ProjectCover (web)

| Field | Value |
|---|---|
| Component | ProjectCover |
| Description | Ảnh bìa 16:9 trong thẻ dự án và đầu trang chi tiết |
| Category | display |

| State | Mô tả | Trigger |
|---|---|---|
| default | Ảnh WebP 16:9 cắt giữa | có ảnh bìa |
| none | Không hiển thị, không chừa khoảng trống | chưa có ảnh bìa |
| error | Nền trung tính cùng tỷ lệ | ảnh không tải được |
| loading | Nền trung tính, nạp lười ngoài khung nhìn | đang tải |

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| src | string | no | — | Đường dẫn công khai ổn định |
| alt | string | no | tên dự án | Mô tả theo ngôn ngữ trang |
| priority | boolean | no | false | Ảnh ở đầu trang chi tiết nạp ưu tiên |

- Khai báo `width` và `height` hoặc `aspect-ratio` để không gây dịch chuyển bố cục (Lighthouse).

## Responsive

| Breakpoint | Admin Media | Public |
|---|---|---|
| `xs`, `sm`, `md` | Lưới 2 cột; hộp thoại gần toàn màn hình | Thẻ dự án một cột (`xs`, `sm`), hai cột (`md`) |
| `lg` | Lưới 3 cột | Lưới 3 cột |
| `xl` | Lưới 4 cột | Như `lg`, nội dung tối đa 1120 px |

## Assumptions & Open Questions

None.
