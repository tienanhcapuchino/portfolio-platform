# Interaction Spec – U6 Admin Content

Đầu vào: `mockups.md` (cùng thư mục), `inception/user-stories/stories.md`, `inception/requirements-analysis/requirements.md` và [Q1]–[Q6] trong `refined-mockups-questions.md`. Mô tả thành phần theo `component-spec-template.md`. `BilingualEditor`, `SortableList` và `ConfirmDeleteDialog` đã có đặc tả ở chương trình (`docs/inception/refined-mockups/interaction-spec.md`); dưới đây mở rộng cho U6 và thêm thành phần mới.

## Nguyên tắc tương tác của U6

- Mọi thao tác ghi (lưu, xuất bản, gỡ xuất bản, xóa mềm, khôi phục, xóa hẳn, đổi thứ tự) gửi kèm số phiên bản đang soạn; API từ chối bản cũ (US7.1, US7.3) và giao diện đưa chủ site tới `ConflictDialog`.
- Mọi thông báo lỗi và cảnh báo theo ngôn ngữ admin đang chọn, một ngôn ngữ tại một thời điểm (US11.2); lỗi nằm trong vùng `aria-live`, không tự ẩn và không bắt chủ site di chuyển focus (AC12.3.4).
- Sau mỗi thao tác ghi thành công thông báo "Đã lưu, trang public cập nhật trong vài giây". Lỗi làm mới site chỉ được ghi vào nhật ký, giao diện không hiện riêng (AC10.1.2).
- Không có hộp thoại lồng hộp thoại: các tình huống cần hộp thứ hai (ví dụ xung đột trong hộp Kinh nghiệm) thay nội dung của hộp hiện tại.

## BilingualEditor (mở rộng cho Dự án, trang chính sách, Hồ sơ)

| Field | Value |
|---|---|
| Component | BilingualEditor |
| Description | Biểu mẫu song ngữ gồm hai tab "English" và "Tiếng Việt" và các trường chung, có thanh trạng thái lưu |
| Category | input |

| State | Mô tả | Trigger |
|---|---|---|
| loading | Skeleton cùng kích thước biểu mẫu | mở nội dung |
| default | Dữ liệu đã lưu, thanh trạng thái "Đã lưu" | tải xong |
| dirty | "Chưa lưu"; rời trang thì hỏi xác nhận | người dùng gõ |
| saving | Nút Lưu đang xử lý, biểu mẫu không khóa nhưng không gửi lần hai | bấm Lưu |
| saved | "Đã lưu, trang public cập nhật trong vài giây", số phiên bản tăng đúng một (AC7.1.1) | API thành công |
| validation-error | Lỗi dưới từng ô, tab chứa lỗi có dấu "!" và chữ, giữ nguyên chữ đang soạn | API trả lỗi xác thực (slug, độ dài, thành phần không hợp lệ) |
| too-large | "Nội dung quá lớn" nêu giới hạn 1 MiB | HTTP 413 (AC12.1.2) |
| conflict | Mở `ConflictDialog` | lưu bằng bản cũ (AC7.1.2) |
| restore-available | `DraftRestoreBanner` hiện ở đầu | có bản giữ ở trình duyệt |
| network-error | Giữ chữ, báo lỗi và nút Thử lại | mất kết nối |
| session-expired | Giữ chữ, thông báo trong `role="alert"` "Phiên đã hết hạn. Chữ của bạn đã được giữ ở trình duyệt, hãy đăng nhập lại", rồi đưa tới đăng nhập | lưu trả 401 (US9.1) |
| cancelling | Hỏi "Bỏ thay đổi chưa lưu?" khi có chữ chưa lưu; không tạo bản giữ | bấm Hủy hoặc rời trang |

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| contentType | `project`, `site-page`, `profile` | yes | — | Quyết định trường, có slug và xuất bản hay không |
| value | object | yes | — | Dữ liệu đã lưu kèm số phiên bản |
| onSave | function | yes | — | Gửi dữ liệu kèm số phiên bản |
| onPublish, onUnpublish | function | no | — | Chỉ có cho Dự án và trang chính sách |

- Tab ngôn ngữ: dấu "!" kèm chữ "chưa điền đủ" cho tab thiếu trường bắt buộc để xuất bản (không chỉ màu).
- Điều kiện xuất bản tính theo từng ngôn ngữ: Dự án cần tiêu đề, tóm tắt, nội dung; trang chính sách cần tiêu đề, nội dung; chuỗi chỉ gồm khoảng trắng là trống (AC1.5.1–AC1.5.3, AC6.2.1).
- Hộp xuất bản liệt kê từng ngôn ngữ với kết quả kiểm tra bằng chữ; xuất bản một ngôn ngữ kèm cảnh báo ngôn ngữ còn lại chưa có (AC1.6.1).
- Trạng thái hiển thị theo từng ngôn ngữ bằng chữ ("vi: Đã xuất bản, en: Nháp") cùng kiểu ở danh sách, đầu trình sửa và danh sách trang chính sách; "Gỡ xuất bản" đưa cả nội dung về nháp ở mọi ngôn ngữ (AC1.7.1, AC6.2.3) và hộp xác nhận nêu rõ điều đó. Cách lưu trạng thái theo ngôn ngữ chốt ở Functional Design (OQ-U6-5).
- Hộp xóa mềm Dự án đang xuất bản cảnh báo trang công khai biến khỏi site trong ≤ 10 giây (AC1.8.1).
- **Truy cập:** `h1` là tên nội dung; tab ngôn ngữ dùng `Tabs` có `role="tablist"`; lỗi gắn `aria-invalid` và `aria-describedby`; kết quả lưu được thông báo trong vùng `aria-live="polite"`, lỗi trong `role="alert"`.

## SlugField (mới)

| Field | Value |
|---|---|
| Component | SlugField |
| Description | Ô slug tự sinh từ tiêu đề, khóa sau lần xuất bản đầu |
| Category | input |

| State | Mô tả | Trigger |
|---|---|---|
| auto | Giá trị sinh từ tiêu đề tiếng Anh, hoặc tiếng Việt nếu tiếng Anh trống; cập nhật khi tiêu đề đổi và chủ site chưa sửa tay | tạo mới |
| manual | Chủ site đã sửa tay; không tự sinh lại | gõ vào ô |
| empty-required | Ô trống, nhãn "Nhập slug" và lỗi khi lưu | cả hai tiêu đề trống hoặc không có ký tự hợp lệ (AC1.3.3) |
| duplicate | Lỗi nêu slug trùng, nội dung giữ slug, "đang ở danh sách" hoặc "đang ở thùng rác" | API từ chối (AC1.4.1–AC1.4.3) |
| locked | `readonly` kèm chữ giải thích | Dự án từng xuất bản (AC1.3.5) |

- Quy tắc sinh slug: chữ thường, bỏ dấu, ký tự không phải chữ và số thành gạch ngang, gộp gạch ngang liền nhau; kết quả hợp lệ theo `ContentRules.IsValidSlug` (FR6A.3). Không tự thêm hậu tố khi trùng; chủ site tự sửa (FR6A.4). Trang chính sách hiện slug cố định dạng chữ.
- Bản xem trước slug sinh phía trình duyệt chỉ để gợi ý; API là nơi quyết định.

## MarkdownPreview và thanh công cụ chèn (mới)

| Field | Value |
|---|---|
| Component | MarkdownEditor, MarkdownPreview |
| Description | Vùng soạn Markdown và xem trước dựng cùng đầu ra HTML với site công khai |
| Category | input, display |

| State | Mô tả | Trigger |
|---|---|---|
| default | Soạn bên trái, xem trước bên phải (từ `lg`); hai tab Soạn/Xem trước dưới `lg` | mở trình sửa |
| invalid-component | Thành phần ngoài danh sách bị gạch chân, chữ "Thành phần không hỗ trợ" tại vị trí | gõ thành phần lạ (AC2.2.2) |
| save-blocked | Lưu bị từ chối, thông báo nêu vị trí | nội dung có thành phần không hợp lệ (AC2.2.3) |
| sanitized | Mã nguy hiểm (ví dụ `script`) không chạy trong xem trước | nhập mã nguy hiểm (AC2.1.2) |

- Thanh công cụ: Chèn ảnh (mở `ImagePickerDialog`), Chèn thành phần (menu danh sách nhỏ, chờ OQ-U6-3). Không có ô dán URL ảnh ngoài (AC2.3.2).
- Xem trước dùng cùng bộ dựng và cùng bộ làm sạch với web; kiểm tra tự động so sánh cấu trúc HTML đầu ra của hai bên, không so kiểu dáng CSS (AC2.1.3).
- **Truy cập:** vùng soạn là `textarea` có nhãn; xem trước là vùng `aria-label="Xem trước"`; phím Tab luôn rời khỏi vùng soạn (không giữ focus); nút thanh công cụ có nhãn chữ.

## ImagePickerDialog (mới)

| Field | Value |
|---|---|
| Component | ImagePickerDialog |
| Description | Chọn một ảnh từ thư viện Media để chèn vào nội dung, đặt ảnh bìa hoặc ảnh đại diện |
| Category | feedback |

| State | Mô tả | Trigger |
|---|---|---|
| loading | Skeleton lưới | mở hộp |
| default | Lưới ảnh 1:1, phân trang 24 ảnh, chọn một, "Chèn" tắt đến khi chọn | tải xong |
| empty | "Thư viện chưa có ảnh" và nút "Đến màn Media" | thư viện trống |
| error | Thông báo và Thử lại | lỗi tải |
| submitting | Nút đang xử lý | bấm nút xác nhận |

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| purpose | `insert`, `cover`, `avatar` | yes | — | Đổi tên nút xác nhận |
| onSelect | function | yes | — | Trả về ảnh được chọn |

- Dùng lại `MediaGrid` của U5 ở chế độ chọn (mỗi ô là `radio` trong `radiogroup` có tên "Ảnh trong thư viện"); đổi trang được thông báo ("Trang 2/3"). Esc đóng; focus trả về nút đã mở hộp.

## ConflictDialog (mới)

| Field | Value |
|---|---|
| Component | ConflictDialog |
| Description | So sánh bản đang soạn với bản mới trên máy chủ khi lưu bị từ chối vì bản cũ |
| Category | feedback |

| State | Mô tả | Trigger |
|---|---|---|
| compare | Hai cột "Bản của tôi" và "Bản mới trên máy chủ", trường khác nhau đánh dấu "(đã đổi)" | lưu bằng bản cũ; khôi phục bản giữ khi nội dung đã đổi (AC9.2.1) |
| confirm-reload | Xác nhận "Chữ đang soạn sẽ mất" trước khi tải bản mới | chọn Tải bản mới |
| notice-only | Chỉ thông báo "nội dung đã đổi ở nơi khác", mục được tải lại | xóa mềm, khôi phục, xóa hẳn hoặc đổi thứ tự bằng bản cũ (AC7.3.1, AC4.3.3) |
| copied | "Đã sao chép chữ của bạn" | chọn Sao chép; dự phòng ô chọn sẵn nếu Clipboard API bị chặn |

- Chữ đang soạn luôn được giữ trong trình sửa phía sau cho tới khi chủ site chọn Tải bản mới (AC7.2.1). Bản mới tải từ máy chủ, không sửa gì ở máy chủ.
- **Truy cập:** `role="alertdialog"` có tên và mô tả; nội dung được đọc ra khi mở mà không cần di chuyển focus (AC7.2.4); focus ban đầu vào "Sao chép chữ của tôi"; trường khác nhau có chữ "(đã đổi)" cho trình đọc màn hình.

## DraftRestoreBanner (mới)

| Field | Value |
|---|---|
| Component | DraftRestoreBanner |
| Description | Banner mời khôi phục chữ chưa lưu đã giữ ở trình duyệt |
| Category | feedback |

| State | Mô tả | Trigger |
|---|---|---|
| available | "Có bản chưa lưu từ <thời gian> trên thiết bị này" với nút Khôi phục và Bỏ | có bản giữ chưa quá 7 ngày |
| restored | Chữ đã vào trình sửa, chưa lưu; thanh trạng thái "Chưa lưu" | bấm Khôi phục khi nội dung chưa đổi (AC9.2.2) |
| conflict | Chuyển sang `ConflictDialog` | bấm Khôi phục khi nội dung đã đổi (AC9.2.1) |
| discarded | Banner biến mất, bản giữ bị xóa | bấm Bỏ, sau xác nhận một bước |

- Bản giữ chỉ chứa chữ nội dung đang soạn; không chứa mật khẩu, mã xác thực hay mã phiên; không gửi ra ngoài trình duyệt khi chưa lưu; tự xóa khi lưu thành công hoặc sau 7 ngày (AC9.1.1–AC9.1.4). Xóa hẳn Kinh nghiệm hoặc Kỹ năng cũng xóa bản giữ của mục đó (AC4.2.2).
- **Vị trí:** đầu trình sửa toàn trang; trong hộp thoại với Kinh nghiệm và Kỹ năng, kể cả hộp tạo mới có bản giữ của lần tạo chưa lưu (khóa theo loại nội dung).
- **Truy cập:** nằm trong vùng `role="status"` (`aria-live="polite"`) có nhãn nên được đọc ra khi xuất hiện; không cướp focus.

## SortableList (mở rộng cho Kinh nghiệm)

- Kéo thả bằng tay nắm; nút Lên/Xuống có nhãn "Chuyển <tên> lên" và "Chuyển <tên> xuống", nút đầu và cuối danh sách bị tắt đúng hướng; mỗi thay đổi báo trong `aria-live` ("Đã chuyển <tên> lên vị trí 2 trong 5"). Thứ tự lưu ngay khi thả kèm số phiên bản; thất bại vì bản cũ thì tải lại thứ tự mới và hiện thông báo (AC4.3.1–AC4.3.3). Kỹ năng không có sắp xếp.

## ConfirmDeleteDialog (mở rộng)

- Dùng `AlertDialog` cho xóa mềm Dự án, xóa hẳn Dự án, Kinh nghiệm và Kỹ năng (mockups A13). Nội dung nêu tên mục; xóa hẳn nói rõ không hoàn tác được; Hủy là focus mặc định. Trạng thái: deleting, delete-error (giữ hộp, Thử lại), conflict (đóng hộp, tải lại mục, thông báo).

## ProjectTrashTabs (mới)

- Hai tab "Đang dùng (n)" và "Thùng rác (n)" dùng chung một `Table`; đổi tab giữ focus ở tab vừa chọn và thông báo số dòng ("Thùng rác, 2 dự án"). Dưới `lg` bảng thành thẻ. Hành động trong thùng rác: Khôi phục và Xóa hẳn (xác nhận). Khôi phục đưa dự án về tab "Đang dùng" kèm thông báo.

## Hành vi đồng thời và nền

- Hai tab trình duyệt cùng sửa một nội dung: tab lưu sau bằng bản cũ nhận `ConflictDialog` (AC7.1.2). Đổi thứ tự hai tab cùng lúc: tab sau bị từ chối và tải lại (AC4.3.3).
- Đặt ảnh bìa từ màn Media (U5) hay từ trình sửa Dự án cho cùng kết quả; trình sửa Dự án tải lại ảnh bìa khi mở (AC8.2.1, AC8.2.2).
- Hai thao tác ghi cùng tác động lên một Dự án gần như cùng lúc không gây bế tắc (hành vi API, NFR18); giao diện chỉ hiện kết quả cuối.

## Responsive

| Breakpoint | Danh sách | Trình sửa | Hộp thoại |
|---|---|---|---|
| `xs`, `sm` | Thẻ một cột | Một cột; tab Soạn/Xem trước | Gần toàn màn hình |
| `md` | Thẻ hai cột | Như `xs`; tab ngôn ngữ giữ nguyên | Rộng tối đa 640 px |
| `lg`, `xl` | Bảng đầy đủ | Soạn và xem trước hai cột | `ConflictDialog` rộng tối đa 960 px, còn lại 640 px |

Không có màn hình nào cuộn ngang toàn trang trong khoảng 360–1920 px; bảng và khối mã cuộn trong khung riêng.

## Assumptions & Open Questions

### Assumptions

None.

### Open questions

- **OQ-U6-1**, **OQ-U6-3**, **OQ-U6-4**, **OQ-U6-5** như ở `mockups.md`: danh sách trường, thành phần Markdown, giới hạn trường ngắn và cách lưu trạng thái xuất bản theo ngôn ngữ chốt ở Functional Design.

## Sources

- `mockups.md`, `design-system-mapping.md`, `accessibility-checklist.md` (cùng thư mục)
- `inception/user-stories/stories.md`
- `inception/requirements-analysis/requirements.md`
- `docs/inception/refined-mockups/interaction-spec.md`
- `docs/u5-media/inception/refined-mockups/interaction-spec.md`
