# Functional Spec – u11-site-branding

Đầu vào: `unit-of-work.md`, `unit-of-work-story-map.md`, `requirements.md`, `components.md`, `contract-summary.md`, `entities.md` và `rules.md` (cùng thư mục). Tài liệu này là nguồn sự thật về luồng và trạng thái; hình ER và bảng quy tắc bên dưới chỉ dẫn xuất từ `entities.md` và `rules.md`. User Stories đã bỏ qua nên luồng dẫn theo FR.

## Luồng 1 – Mở màn hình Cài đặt giao diện (FR26.1, FR26.5; BR26.1, BR26.4)

1. Chủ site đã đăng nhập bấm mục Cài đặt giao diện (A7); chưa đăng nhập thì chuyển về trang đăng nhập (BR26.1).
2. Màn hình ở trạng thái đang tải và gọi đọc dạng thô (C12 `GET`).
3. Thành công: dựng biểu mẫu bốn nhóm từ giá trị đã lưu, hoặc từ mặc định với version 0 khi chưa có bản ghi (BR21.1, BR21.5). Lỗi: trạng thái lỗi kèm nút thử lại, không dựng biểu mẫu rỗng (BR26.4).

## Luồng 2 – Chỉnh, xem trước và lưu (FR21.1, FR26.2, FR26.3, FR26.6; BR21.x, BR22.x, BR23.x, BR24.x, BR25.x, BR26.x)

1. Chủ site đổi giá trị ở một hoặc nhiều nhóm: chọn ảnh từ thư viện cho logo và favicon, chọn kiểu hiển thị, chọn theme cho từng site, gõ Tên site và bản quyền.
2. Hai khung xem trước dựng ngay trong trang theo giá trị đang chọn; không gọi máy chủ (BR26.3).
3. Chủ site bấm Lưu; nút bị vô hiệu cho tới khi có phản hồi (BR26.5). Trình duyệt gửi cả bản với `If-Match` là version đã đọc.
4. Máy chủ kiểm tra theo thứ tự: quyền quản trị và Origin (BR21.2), kích thước thân, `If-Match` (BR21.1), rồi từng trường: theme (BR24.1), kiểu hiển thị (BR22.4), ảnh còn trong Media (BR22.6), bản tối cần có bản sáng (BR22.3), favicon vuông và đủ lớn (BR23.1), độ dài (BR25.3), chỗ chèn lạ (BR25.1) và văn bản thuần (BR25.4). Mọi lỗi được gom và trả cùng lúc; có lỗi thì không lưu gì (BR21.3).
5. Trong một giao dịch: ghi bản ghi duy nhất (tạo ở version 1 khi chưa có, tăng một khi đã có), thay các dòng đăng ký ảnh vai trò logo và favicon theo tập ảnh mới và hủy các dòng ảnh không còn dùng (BR22.5).
6. Sau giao dịch: báo CacheRefresh thẻ `branding` (BR21.6); mất tín hiệu chỉ ghi cảnh báo.
7. Máy chủ trả bản đã lưu kèm version mới; màn hình lấy đó làm cơ sở, bỏ trạng thái "chưa lưu" và báo thành công. Lưu thất bại thì giữ nguyên giá trị đang soạn và nêu lý do (BR26.4).

## Luồng 3 – Khôi phục mặc định một nhóm (FR26.4; BR26.2)

1. Chủ site bấm khôi phục ở một nhóm; hộp xác nhận nêu rõ nhóm nào sẽ về mặc định.
2. Xác nhận thì các trường của nhóm đó trong biểu mẫu về giá trị mặc định (Logo: không logo, kiểu besideName; Favicon: không có; Theme: claude cả hai; Tên site và bản quyền: để trống) và xem trước đổi theo; chưa lưu gì.
3. Chỉ khi bấm Lưu thì thay đổi được áp thật (Luồng 2). Các nhóm khác không bị đụng.

## Luồng 4 – Xung đột phiên bản (FR21.5; BR21.1, BR26.6)

1. Lưu nhận `409 version_conflict` kèm bản hiện tại (`current`).
2. Hộp thông báo 'Cài đặt đã đổi ở nơi khác' hiện, không nêu khác biệt (Q5 = A). Màn hình giữ nguyên giá trị đang soạn.
3. Hai lựa chọn: tải bản mới và bỏ thay đổi đang soạn (biểu mẫu dựng lại từ `current`), hoặc giữ giá trị đang soạn, lấy version của `current` làm cơ sở và để chủ site lưu lại.

## Luồng 5 – Chọn ảnh và ràng buộc ảnh (FR22.1, FR22.5, FR22.6, FR23.3; BR22.5, BR22.6, BR23.1)

1. Chọn ảnh mở hộp chọn từ thư viện Media (S2); chỉ có ảnh đã có trong thư viện, không nhập địa chỉ ngoài.
2. Favicon không vuông hoặc dưới 256 px thì biểu mẫu báo lý do ngay khi chọn (kiểm tra ở trình duyệt từ kích thước ảnh) và máy chủ kiểm tra lại khi lưu.
3. Ở trang Media, xóa ảnh đang dùng làm logo hoặc favicon bị chặn và thông báo nêu 'Cài đặt giao diện' cùng vai trò (BR22.5).

## Luồng 6 – Khách xem Public site (FR21.3, FR22.3, FR22.4, FR24.5, FR25.2; BR21.x, BR22.x, BR24.5, BR25.2, BR27.3)

1. Layout gốc đọc giá trị công khai (C11, `lang` theo ngôn ngữ của trang) với thời hạn chờ, có cache gắn thẻ `branding` và `profile`.
2. Đọc lỗi, quá hạn, `503` hoặc không phải JSON: dùng mặc định (BR21.5) và không lưu kết quả đó dưới thẻ (BR27.2); trang vẫn dựng, không 5xx (BR27.3).
3. Theme đặt trên phần tử gốc ngay trong HTML trả về (BR24.5). Header hiện logo theo BR22.1 và BR22.2 theo kiểu của BR22.4, với `width` và `height` để không xê dịch (BR22.7); không có logo thì tên site bằng chữ. Footer hiện bản quyền với {year} và {name} thay vào (BR25.2). Favicon là ảnh vuông của Media hoặc `icon.svg` mặc định (BR23.2).
4. Nút chuyển sáng và tối của khách vẫn hoạt động, lựa chọn của khách được giữ khi chủ site đổi theme (BR24.2).

## Luồng 7 – Admin: khung và trang đăng nhập (FR22.4, FR25.2, FR27.1, FR27.2; BR27.1, BR27.2)

1. Sau đăng nhập, thanh bên và ngăn kéo hiện logo (hoặc tên site), theme Admin và bản quyền ở chân, lấy từ đọc công khai.
2. Trang đăng nhập (chưa đăng nhập) gọi cùng endpoint công khai qua host admin; thành công thì áp logo, theme và bản quyền (BR27.1).
3. Lỗi, quá hạn, nội dung không phải JSON (ví dụ route Tunnel chưa mở rộng): dùng mặc định, không báo lỗi, đăng nhập không bị chặn hay chậm (BR27.2).

## Trạng thái của màn hình Cài đặt giao diện

```mermaid
stateDiagram-v2
    [*] --> Loading
    Loading --> Error: đọc thất bại
    Error --> Loading: thử lại
    Loading --> Clean: đọc thành công
    Clean --> Dirty: đổi một giá trị
    Dirty --> Dirty: đổi tiếp, khôi phục một nhóm
    Dirty --> Saving: bấm Lưu
    Saving --> Clean: lưu thành công (version mới)
    Saving --> Dirty: lỗi 422 hoặc mạng, giữ giá trị
    Saving --> Conflict: 409
    Conflict --> Clean: tải bản mới, bỏ thay đổi
    Conflict --> Dirty: giữ giá trị, version của current
```

Rời màn hình khi ở `Dirty` hoặc `Saving` thì hỏi xác nhận (BR26.4).

Văn bản thay thế (fallback): Loading chuyển sang Error hoặc Clean; Clean chuyển sang Dirty khi chỉnh; Dirty chuyển sang Saving khi bấm Lưu; Saving chuyển về Clean khi thành công, về Dirty khi lỗi, hoặc sang Conflict khi 409; Conflict về Clean khi tải bản mới hoặc về Dirty khi giữ giá trị.

## Trạng thái của bản cài đặt đã lưu

```mermaid
stateDiagram-v2
    [*] --> NotCreated: chưa có bản ghi (version 0, mặc định)
    NotCreated --> V1: lưu đầu If-Match 0
    V1 --> Vn: lưu thành công, tăng một
    Vn --> Vn: lưu thành công, tăng một
```

Văn bản thay thế (fallback): chưa có bản ghi đọc thấy version 0; lần lưu đầu tạo version 1; mỗi lần lưu thành công sau đó tăng đúng một; không có xóa.

## Hình ER (dẫn xuất từ entities.md)

```mermaid
erDiagram
    SiteSettings ||--o{ MediaUsage : "đăng ký chỗ dùng"
    SiteSettings }o--o| MediaAsset : "logo, favicon"
    MediaUsage }o--|| MediaAsset : "ảnh đang dùng"
    SiteSettings }o..o| Profile : "tên site dự phòng"
```

Văn bản thay thế (fallback): SiteSettings đăng ký nhiều MediaUsage; SiteSettings tham chiếu tối đa một MediaAsset cho mỗi trường ảnh; MediaUsage tham chiếu một MediaAsset; SiteSettings đọc Profile để lấy tên dự phòng.

## Bảng quy tắc (dẫn xuất từ rules.md)

| Nhóm | Quy tắc | Nội dung ngắn |
|---|---|---|
| 21 | BR21.1 đến BR21.7 | Một bản ghi, version và If-Match, lưu cả bản, tên site dự phòng, mặc định, làm mới cache, thẻ profile |
| 22 | BR22.1 đến BR22.7 | Logo riêng thắng chung, bản tối, kiểu hiển thị, đăng ký ảnh, ảnh raster, width và height |
| 23 | BR23.1, BR23.2 | Favicon vuông ≥ 256 px, một ảnh duy nhất |
| 24 | BR24.1 đến BR24.5 | Năm theme, độc lập hai site, tương phản, chỉ đổi màu, theme ngay trong HTML |
| 25 | BR25.1 đến BR25.5 | {year} và {name}, thay lúc xem, độ dài 120 và 500, văn bản thuần, ba nơi hiển thị |
| 26 | BR26.1 đến BR26.6 | Bốn nhóm, xem trước, trạng thái màn hình, lưu một lần, xung đột chỉ thông báo |
| 27 | BR27.1 đến BR27.3 | Trang đăng nhập, mặc định khi lỗi, không 5xx |

## Sources

- `requirements.md` FR21.1 đến FR27.2, NFR2, NFR21 đến NFR25; `contract-summary.md` C8b, C9b, C11, C12; `mockups.md` S1 đến S6.
- `entities.md`, `rules.md` (cùng thư mục) và `functional-design-questions.md` [Q1]–[Q5].

## Assumptions & Open Questions

- Kiểm tra favicon vuông và đủ lớn ở trình duyệt khi chọn là tiện cho người dùng; kiểm tra có hiệu lực vẫn ở máy chủ (BR23.1). [assumption]
- Tương phản của khung xem trước và bảng màu cụ thể chốt ở Code Generation (OQ-U11-4). [assumption]
