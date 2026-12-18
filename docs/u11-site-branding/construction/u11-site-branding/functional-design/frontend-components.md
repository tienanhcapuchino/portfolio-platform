# Frontend Components – u11-site-branding

Đầu vào: `functional-spec.md`, `rules.md`, `entities.md` (cùng thư mục), `mockups.md`, `interaction-spec.md` và `accessibility-checklist.md` (Refined Mockups), `contract-summary.md` và [Q4]–[Q5] trong `functional-design-questions.md`. Tên thành phần chỉ nêu vai trò; việc đặt tên tệp và API cụ thể thuộc Code Generation.

## Admin: màn hình Cài đặt giao diện (A7)

```
BrandingSettingsPage (A7)
├─ trạng thái: Loading | Error (thử lại) | Form
├─ BrandingForm (một biểu mẫu, một nút Lưu; BR26.5)
│  ├─ LogoGroup  — ba bộ logo (chung, riêng Public, riêng Admin; mỗi bộ có bản sáng và bản tối) + kiểu hiển thị
│  │    └─ ImagePicker (hộp chọn ảnh từ Media, S2) + ô thu nhỏ, nút gỡ
│  ├─ FaviconGroup — một ImagePicker, kiểm tra vuông và ≥ 256 px
│  ├─ ThemeGroup — hai ThemeCardList (Public, Admin); mỗi thẻ có mẫu màu và tên, chọn bằng một lần bấm
│  ├─ TextGroup "Tên site và bản quyền" — ô Tên site (≤ 120) ngay trên ô Bản quyền (≤ 500) + gợi ý {year} và {name}
│  └─ mỗi nhóm có nút Khôi phục mặc định (BR26.2)
├─ PreviewPane — hai khung xem trước (Public, Admin) dựng từ giá trị đang chọn
├─ ConfirmDialog (S4) — khôi phục một nhóm; rời trang khi chưa lưu
└─ ConflictDialog (S5) — chỉ thông báo, hai nút (BR26.6)
```

**Trạng thái (state):** `loaded` (bản đã lưu, version), `draft` (giá trị đang soạn), `dirty` (draft khác loaded), `saving`, `fieldErrors` (từ `422 errors[]` theo `field`), `conflict` (bản `current` của `409`). Xem sơ đồ trạng thái ở `functional-spec.md`.

**Props chính:**

| Thành phần | Props | Ghi chú |
|---|---|---|
| ImagePicker | `value`, `onChange`, `purpose` (logo hoặc favicon), `error` | Chỉ nhận ảnh raster từ thư viện; favicon kiểm tra vuông và ≥ 256 px ngay khi chọn |
| ThemeCardList | `value`, `onChange`, `label` | Nhóm nút radio có nhãn; chọn không chỉ bằng màu (NFR24) |
| PreviewPane | `draft`, `site` (public hoặc admin) | Dựng ở trình duyệt, không gọi lưu (BR26.3) |
| ConflictDialog | `onReload`, `onKeepMine` | Không hiện khác biệt (Q5 = A) |

## Admin: khung và trang đăng nhập (S6)

- `SidebarBrand`: logo hoặc tên site bằng chữ ở đầu thanh bên và ngăn kéo; theme Admin áp lên toàn ứng dụng.
- `SidebarFooter`: dòng bản quyền ở chân thanh bên.
- `LoginBrand`: logo, theme và bản quyền ở trang đăng nhập; lấy từ đọc công khai qua host admin; lỗi, quá hạn hoặc nội dung không phải JSON thì dùng mặc định, không báo lỗi, không chặn đăng nhập (BR27.2).
- Một hook dùng chung đọc giá trị công khai một lần cho phiên và chia sẻ cho ba thành phần trên.

## Web công khai

- `app/layout.tsx` (gốc, dựng theo từng yêu cầu): đọc giá trị công khai (C11) với thời hạn chờ, đặt thuộc tính theme trên `<html>` (BR24.5), khai báo favicon.
- `SiteHeader`: logo theo BR22.1, BR22.2, kiểu theo BR22.4, `width` và `height` để không xê dịch (BR22.7); không có logo thì tên site bằng chữ.
- `SiteFooter`: dòng bản quyền với {year} (năm UTC lúc xem) và {name} thay vào (BR25.2); chuỗi được thoát ký tự khi hiển thị, không chèn HTML (BR25.4).
- Lỗi đọc: dùng mặc định, trang vẫn dựng, kết quả lỗi không lưu cache dưới thẻ `branding` (BR27.2, BR27.3).

## Luồng tương tác

1. Mở A7: tải, dựng biểu mẫu (Luồng 1).
2. Chỉnh một nhóm: xem trước đổi ngay, `dirty` bật, cảnh báo khi rời trang.
3. Khôi phục một nhóm: hộp xác nhận nêu nhóm, xác nhận thì biểu mẫu về mặc định, chưa lưu (Luồng 3).
4. Lưu: một yêu cầu cho cả bản, nút bị vô hiệu khi đang lưu; thành công thì lấy version mới; 422 thì đánh dấu từng trường và đưa tiêu điểm vào trường lỗi đầu; 409 thì mở ConflictDialog (Luồng 2, 4).

## Tích hợp API

| Việc | Điểm gọi | Ghi chú |
|---|---|---|
| Đọc dạng thô | `GET /api/admin/branding` | version 0 khi chưa có bản ghi |
| Lưu | `PUT /api/admin/branding` với `If-Match` | Mọi lỗi `422` ánh xạ theo `field` và `code`, gồm `unknown_placeholder` |
| Chọn ảnh | API Media của U5 | Danh sách ảnh và kích thước |
| Đọc công khai | `GET /api/public/branding?lang=` | Dùng cho trang đăng nhập, thanh bên và web công khai |

## Kiểm tra form

| Trường | Kiểm tra ở trình duyệt | Thông báo |
|---|---|---|
| Tên site | ≤ 120 ký tự sau khi bỏ khoảng trắng; một dòng | nêu giới hạn |
| Bản quyền | ≤ 500 ký tự; chỉ {year} và {name}; một dòng | nêu chuỗi lạ đầu tiên |
| Favicon | vuông, cạnh ≥ 256 px | nêu lý do và kích thước tối thiểu |
| Logo bản tối | cần có bản sáng của cùng bộ | nêu bản nào thiếu |
| Theme, kiểu hiển thị | chọn trong danh sách cố định | - |

Máy chủ luôn kiểm tra lại (BR21.3); kiểm tra ở trình duyệt chỉ để báo sớm.

## Trợ năng

Dùng được bằng bàn phím; mọi điều khiển có nhãn; thẻ theme không dùng màu làm dấu hiệu duy nhất; hộp thoại bẫy tiêu điểm và trả tiêu điểm khi đóng; dùng được từ 360 px (NFR24; checklist C1 đến C22 ở `accessibility-checklist.md`).

## Sources

- `mockups.md` S1 đến S6, `interaction-spec.md`, `accessibility-checklist.md`; `rules.md` BR22 đến BR27; `functional-spec.md` Luồng 1 đến 7.
- `functional-design-questions.md` [Q4] (nhóm Tên site và bản quyền), [Q5] (hộp xung đột chỉ thông báo).

## Assumptions & Open Questions

- Mockups S1 đã duyệt chưa có ô Tên site; Q4 = A đặt ô vào nhóm Bản quyền đổi tên "Tên site và bản quyền". Mockups không sửa; Code Generation theo Q4 và ghi chú sai khác này ở bản bàn giao. [assumption]
