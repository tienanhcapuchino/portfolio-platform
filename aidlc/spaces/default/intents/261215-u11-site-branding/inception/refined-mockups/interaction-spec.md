# Interaction Spec – U11 Site Branding

Đầu vào: `mockups.md` (cùng thư mục), `inception/requirements-analysis/requirements.md` và [Q1]–[Q4] trong `refined-mockups-questions.md`.

## Nguyên tắc tương tác của U11

- Màn hình Cài đặt (S1) là một biểu mẫu duy nhất với một lần Lưu cho cả bản [Q4]; lưu gửi kèm số phiên bản đang soạn, bản cũ không đè được bản mới (FR21.5; cơ chế như U6 ADR-006).
- Mọi chữ và thông báo theo ngôn ngữ Admin đang chọn, một ngôn ngữ tại một thời điểm (FR6.6). Lỗi nằm trong vùng `aria-live` hoặc `role="alert"`, không tự ẩn; thành công dùng `Sonner`.
- Áp dụng lên Public site là hiệu ứng phụ của lần lưu thành công: sau khi lưu, giá trị mới hiện trên site trong ≤ 10 giây (NFR2). Lỗi làm mới site chỉ ghi nhật ký, giao diện không báo lỗi cho chủ site (giống U6).
- Không có hộp thoại lồng hộp thoại (hộp xung đột S5 không có hộp xác nhận thứ hai).
- Đóng hoặc tải lại tab khi có thay đổi chưa lưu dùng cảnh báo của trình duyệt (`beforeunload`); điều hướng trong ứng dụng dùng hộp S4.
- Xem trước chỉ đọc giá trị đang chọn trong trang, không gọi API và không đổi chế độ sáng/tối của người đang dùng Admin [Q2].

## SettingsForm (S1)

| Field | Value |
|---|---|
| Component | SettingsForm |
| Description | Biểu mẫu bốn nhóm Logo, Favicon, Theme, Bản quyền, một nút Lưu, hai khung xem trước |
| Category | input |

| State | Mô tả | Trigger |
|---|---|---|
| loading | Skeleton cùng kích thước các nhóm | mở màn hình |
| load-error | Thông báo lỗi và nút Thử lại, không hiện biểu mẫu rỗng | API đọc lỗi |
| default | Giá trị đã lưu (hoặc mặc định nếu chưa cấu hình), nút Lưu tắt | tải xong |
| dirty | "Chưa lưu thay đổi", nút Lưu bật; rời trang thì hỏi xác nhận | người dùng đổi giá trị |
| saving | Nút Lưu vô hiệu và hiện "Đang lưu", không gửi lần hai (FR26.6) | bấm Lưu |
| saved | "Đã lưu, Public site cập nhật trong vài giây"; số phiên bản tăng đúng một | API thành công |
| validation-error | Lỗi dưới từng nhóm, nhóm có dấu "!" và chữ "cần sửa"; focus vào ô lỗi đầu tiên; không lưu gì, giữ nguyên giá trị | API trả lỗi xác thực |
| conflict | Mở `ConflictDialog` (S5) | lưu bằng bản cũ |
| conflict-kept | Đã chọn "Giữ giá trị của tôi": số phiên bản nền đã cập nhật, nút Lưu bật, Lưu kế tiếp ghi đè bản mới; nếu cập nhật số phiên bản thất bại thì nút Lưu tắt kèm Thử lại | chọn Giữ giá trị của tôi |
| network-error | Giữ giá trị, báo lỗi và nút Thử lại | mất kết nối |
| session-expired | Giữ giá trị, `role="alert"` hướng dẫn đăng nhập lại | API trả 401 |
| cancelling | Hỏi "Bỏ thay đổi chưa lưu?" (S4) | bấm rời trang khi có thay đổi |

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| value | object | yes | — | Cài đặt đã lưu kèm số phiên bản |
| onSave | function | yes | — | Gửi cả bản kèm số phiên bản |
| onReset | function | no | — | Khôi phục một nhóm về mặc định trong màn hình |

## ThemePicker (nhóm Theme)

| Field | Value |
|---|---|
| Component | ThemePicker |
| Description | Nhóm radio các thẻ theme, mỗi thẻ có ô màu mẫu và tên; một bộ cho Public site và một bộ cho Admin [Q1] |
| Category | input |

| State | Mô tả | Trigger |
|---|---|---|
| default | Một thẻ đang chọn có chữ "Đang chọn" | tải xong |
| focused | Viền focus rõ trên thẻ, chữ vẫn đọc được | Tab hoặc phím mũi tên |
| selected | Thẻ mới "Đang chọn"; khung xem trước đổi theo ngay | bấm thẻ hoặc phím Space |
| disabled | Thẻ mờ khi đang lưu | saving |

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| target | `public`, `admin` | yes | — | Hàng thẻ này áp cho site nào |
| themes | list | yes | — | Năm theme dựng sẵn kèm màu mẫu |
| value | theme id | yes | `claude` | Theme đang chọn |

- Bàn phím: là `radiogroup`; phím mũi tên đổi thẻ trong hàng, Tab chuyển sang hàng kế. Nhãn mỗi thẻ nêu cả site và tên theme ("Public site: Ocean").

## LogoField / FaviconField

| Field | Value |
|---|---|
| Component | ImageField |
| Description | Ô chọn một ảnh từ Media: thu nhỏ, nút Chọn ảnh, nút Gỡ ảnh |
| Category | input |

| State | Mô tả | Trigger |
|---|---|---|
| empty | "Chưa chọn ảnh" và nút Chọn ảnh; Public site và Admin dùng tên site bằng chữ (logo) hoặc favicon mặc định | chưa đặt hoặc đã gỡ |
| selected | Thu nhỏ có chữ thay thế nêu tên ảnh, nút Chọn lại và Gỡ ảnh | chọn xong |
| broken | "Không tải được ảnh" kèm nút Chọn lại | ảnh lỗi hoặc bị xóa khỏi Media |
| invalid | Lỗi dưới ô (favicon không vuông hoặc quá nhỏ) | API hoặc kiểm tra tại chỗ |

- Ảnh nào đang được chọn thì được đăng ký "đang dùng" lúc lưu; đổi hoặc gỡ ảnh hủy đăng ký ảnh cũ (FR22.5). Gỡ ảnh chỉ đổi giá trị trong màn hình đến khi bấm Lưu.

## BrandingPreview

| Field | Value |
|---|---|
| Component | BrandingPreview |
| Description | Hai khung thu nhỏ (Public site, Admin) dựng bằng token của theme đang chọn, có công tắc sáng/tối [Q2] |
| Category | display |

| State | Mô tả | Trigger |
|---|---|---|
| default | Theo giá trị đang chọn, chế độ sáng | mở màn hình |
| dark | Chế độ tối | công tắc Tối |
| no-logo | Hiện tên site bằng chữ | chưa chọn logo |
| broken-logo | Hiện tên site bằng chữ, không biểu tượng ảnh hỏng | ảnh lỗi |

- `aria-hidden` cho phần minh họa; một dòng chữ mô tả ngay phía trên ("Xem trước: Public site, theme Ocean, chế độ tối") nằm trong vùng `aria-live="polite"` để trình đọc biết khi giá trị đổi.

## Hộp xác nhận (S4) và xung đột (S5)

- Khôi phục mặc định (nhóm): `AlertDialog`, focus ban đầu vào Hủy, nội dung nêu nhóm và giá trị mặc định; xác nhận chỉ đổi giá trị trong màn hình (FR26.4).
- Bỏ thay đổi: `AlertDialog`, focus ban đầu vào "Ở lại".
- Xung đột (S5): `alertdialog`, focus vào "Giữ giá trị của tôi"; "Tải bản mới" không có hộp xác nhận thứ hai, hộp đã nêu rõ giá trị đang chọn sẽ mất.

## Hành vi ngoài S1

- **Public site – chọn logo theo giao diện**: bản tối khi giao diện tối và có bản tối, không thì bản thường (FR22.2).
- **Public site – theme**: theme đi cùng HTML đầu tiên (trên phần tử gốc) nên khách không thấy một khoảnh khắc sai theme (FR24.5); chế độ sáng/tối đã chọn của khách giữ nguyên khi chủ site đổi theme.
- **Public site – cài đặt không đọc được**: dùng giá trị mặc định (tên site bằng chữ, theme Claude, bản quyền mặc định), không lỗi và không xê dịch (NFR22).
- **Admin – trang đăng nhập**: lấy logo, theme, bản quyền qua API công khai; lỗi hoặc quá thời hạn chờ thì dùng mặc định và không chặn đăng nhập (FR27.2).

## Responsive

| Điểm gãy | Hành vi |
|---|---|
| ≥ `lg` | Các nhóm xếp dọc trong cột rộng; hai khung xem trước cạnh nhau |
| < `lg` | Hai khung xem trước xếp dọc; hàng thẻ theme tự xuống dòng; thanh bên Admin là ngăn kéo có logo và bản quyền |
| 360 px | Mọi điều khiển dùng được, không cuộn ngang; nút cao tối thiểu 44 px |
