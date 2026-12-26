# ADR-0046: Kiểm giao diện public bằng ảnh chụp của chính site

Ngày: 26/12/2026 · Trạng thái: Accepted · Thay dòng "parity với prototype" của [ADR-0044](0044-public-themes.md).

## Bối cảnh

Bài parity (U15) so bản local với `prototype.html` để dựng lại design v7. Sau đó site đã cố ý khác prototype ở nhiều chỗ: 337/386 ca đỏ sẵn, mỗi lượt 17–30 phút, và một thay đổi mới bị chìm trong các ca đỏ cũ.

## Quyết định

- Ảnh chuẩn là ảnh của chính site, so bằng `toHaveScreenshot` trong `tests/e2e/specs/web-visual.spec.ts`, trên dữ liệu `seed-sample`.
- Đổi design có chủ ý: chủ dự án xem ảnh khác, đồng ý thì cập nhật bằng `scripts/e2e.ps1 -UpdateSnapshots` và commit ảnh.
- Gỡ `scripts/design-parity.ps1` và runner trong `tests/e2e/parity/`. `prototype.html` và `CHANGES-v7.md` giữ làm tài liệu lịch sử.

## Hệ quả

- Lỗi giao diện mới hiện ra ngay; không còn đo độ giống prototype.
- Ảnh được tạo trong image e2e (Linux), nên so trên máy và trên CI giống nhau.
- Dữ liệu khác `seed-sample` làm spec đỏ.
