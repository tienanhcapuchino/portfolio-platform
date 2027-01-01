# ADR-0048: Bố cục CV PDF do admin cấu hình (01/01/2027)

Trạng thái: Accepted. Amend ADR-0013. Kế hoạch: [U12 CV Studio](../work/270101-u12-cv-studio.md).

## Bối cảnh

ADR-0013 sinh PDF từ cùng dữ liệu với trang CV để hai bên không lệch. U12 cho chủ dự án chọn mẫu, màu, thứ tự và bật tắt mục, dự án và freelance của riêng bản PDF.

## Quyết định

- PDF vẫn dựng từ cùng dữ liệu public, nhưng được phép khác trang CV về mục hiển thị, thứ tự mục, thứ tự và mức chi tiết của dự án.
- Khi bật freelance, Work và Freelance theo thứ tự trong admin (`DisplayOrder`). Trang HTML vẫn sắp theo tháng, nên hai bên có thể khác thứ tự.
- Hai mẫu cố định trong code (Classic, Professional), font Geist Regular và Bold, cỡ chữ và khoảng cách thuộc về mẫu. Cơ sở dữ liệu chỉ giữ settings có `schemaVersion`.
- Classic giữ đúng bản PDF trước đó. Professional: dải màu `heading` tràn lề ở đầu trang 1 chứa tên và liên hệ (chữ trắng), tiêu đề mục có đường kẻ, tên vị trí, dự án và ngày màu `heading`, bullet vuông, kỹ năng hai cột. Chữ trắng trên `heading` có tương phản đúng bằng `heading` trên trắng, nên luật 4.5:1 sẵn có đã bao.
- Chưa publish thì dùng Classic, cho ra đúng các lệnh vẽ như trước.
- Bộ màu: hai bộ của hai mẫu nằm trong code (không sửa, không xoá); bộ của chủ dự án nằm ở bảng `cv_palettes` (tạo sẵn hai bộ). Layout chép mã màu, không trỏ tới bộ, nên xoá bộ không đổi CV nào.
- Xem trước trong admin dùng PDF.js. Ngân sách bundle admin tách hai phần: 250 KB gzip cho JavaScript không thuộc PDF.js, 550 KB gzip riêng cho PDF.js và worker (áp dụng cùng màn admin). CSP không đổi. pdfjs 6 không còn đường chạy `eval`, nên không còn tuỳ chọn `isEvalSupported`.
- `mime.types` của image nginx không có `.mjs`; nginx admin có `location` riêng trả worker là `application/javascript`, nếu không `nosniff` sẽ chặn nó.

## Đã cân nhắc

- Nâng một ngân sách chung lên 800 KB: bỏ, vì cổng kích thước mất tác dụng với phần còn lại.
- Xem trước bằng iframe hoặc `blob:`: CSP admin chặn (`object-src 'none'`, `img-src` không có `blob:`).

## Hệ quả

- Đổi mẫu hoặc thêm trường settings cần một bản phát hành; schema cũ phải vẫn đọc được.
- Dependabot sẽ đề xuất major mới của `pdfjs-dist`; nâng thì đo lại ngân sách.
